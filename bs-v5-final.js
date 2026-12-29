/* ==========================================================================
   BLACK STROKE v5 — PHASE 5: FINAL POLISH, FX MODES, TRANSITIONS,
   CLIENT-SIDE SECURITY SELF-AUDIT & EASTER EGGS
   60 FPS safe: zero rAF loops, zero blur/filter, zero continuous @keyframes.
   Hotkey: Alt+P  |  Terminal: p5, fxmode, transitions, audit, eggs, clue, redeem, sudo, credits
   ========================================================================== */
(function () {
  "use strict";

  var STATE_KEY = "bs_v5_final_v1";
  var NAV_KEY   = "bs_v5_p5_nav";

  var FX_MODES = [
    { id: "default",   label: "DEFAULT",   desc: "Clean BlackStroke base theme, zero extra overlay." },
    { id: "scanline",  label: "SCANLINE",  desc: "Static CRT scanlines + faint perimeter trim." },
    { id: "nvg",       label: "NVG",       desc: "Night-vision tactical green tint + vignette." },
    { id: "amber",     label: "AMBER",     desc: "Retro phosphor amber terminal overlay." },
    { id: "redalert",  label: "REDALERT",  desc: "Crimson alert frame + high-contrast perimeter." },
    { id: "blueprint", label: "BLUEPRINT", desc: "Cyber cyan drafting grid overlay." }
  ];

  // Encodes BS{V5_PH4S3_5_C0MPL3T3} safely via char codes
  var FLAG_CODES = [66,83,123,86,53,95,80,72,52,83,51,95,53,95,67,48,77,80,76,51,84,51,125];
  function getSecretFlag() { return String.fromCharCode.apply(null, FLAG_CODES); }
  function getClueB64() { return btoa(getSecretFlag()); }

  var EGGS = [
    { id: "konami",      title: "KONAMI OVERRIDE", hint: "Classic 10-key cheat code with arrows + B + A.", xp: 40 },
    { id: "squad_type",  title: "SQUAD CALLSIGN",  hint: "Type the team's name outside any input box.", xp: 25 },
    { id: "badge_tap",   title: "HUD OVERCLOCK",   hint: "Tap the bottom-left V5.2 badge 5 times fast.", xp: 20 },
    { id: "sudo_try",    title: "ROOT DENIED",     hint: "Ask the terminal for elevated privileges.", xp: 20 },
    { id: "flag_hunt",   title: "CIPHER REDEEM",   hint: "Run 'clue' in terminal, decode via 'ctf b64d', then 'redeem'.", xp: 50 },
    { id: "credits_run", title: "BUILD MANIFEST",  hint: "Inspect squad credits (terminal 'credits' or Alt+Shift+C).", xp: 20 }
  ];

  function defaultState() {
    return {
      fx: "default",
      transitions: true,
      eggs: {}
    };
  }
  function loadState() {
    try {
      var raw = localStorage.getItem(STATE_KEY);
      if (!raw) return defaultState();
      var p = JSON.parse(raw);
      return {
        fx: FX_MODES.some(function (m) { return m.id === p.fx; }) ? p.fx : "default",
        transitions: p.transitions !== false,
        eggs: (p.eggs && typeof p.eggs === "object") ? p.eggs : {}
      };
    } catch (e) { return defaultState(); }
  }
  var state = loadState();

  function saveState() {
    try { localStorage.setItem(STATE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  function bus() { return window.BS5 || null; }
  function toast(t, m, k, ms) { var b = bus(); if (b && b.toast) b.toast(t, m, k, ms); }
  function sfx(n) { var b = bus(); if (b && b.sfx && b.sfx[n]) b.sfx[n](); }
  function escHtml(s) {
    return String(s || "").replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }
  function copyStr(txt, label) {
    if (!txt) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).catch(function () {});
    } else {
      var ta = document.createElement("textarea");
      ta.value = txt;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); } catch (e) {}
      document.body.removeChild(ta);
    }
    toast("CLIPBOARD // COPIED", label || "Copied to clipboard.", "", 1800);
    sfx("ping");
  }
  function downloadFile(name, content, mime) {
    var blob = new Blob([content], { type: mime });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    toast("EXPORT // DONE", "Saved " + name, "", 2000);
  }
  function todayStr() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function motionBlocked() {
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var root = document.documentElement;
    return reduce || root.classList.contains("bs-perf-max") || root.classList.contains("bs-stealth");
  }

  /* ---------- Tactical FX Modes ---------- */
  function ensureOverlay() {
    var ov = document.getElementById("bs-v5-fx-overlay");
    if (!ov) {
      ov = document.createElement("div");
      ov.id = "bs-v5-fx-overlay";
      ov.setAttribute("aria-hidden", "true");
      document.body.appendChild(ov);
    }
    return ov;
  }

  function applyFxMode(id, notify) {
    var valid = FX_MODES.some(function (m) { return m.id === id; }) ? id : "default";
    state.fx = valid;
    saveState();
    ensureOverlay();
    if (valid === "default") document.documentElement.removeAttribute("data-bs-fx");
    else document.documentElement.setAttribute("data-bs-fx", valid);
    updatePill();
    if (activeTab === "fx" && isOpen()) renderFxTab();
    if (notify) {
      toast("FX MODE // " + valid.toUpperCase(), valid === "default" ? "Overlay cleared." : "Static 60 FPS overlay active.", "", 1900);
      sfx("lock");
    }
  }

  function cycleFxMode(notify) {
    var idx = FX_MODES.findIndex(function (m) { return m.id === state.fx; });
    var next = FX_MODES[(idx + 1) % FX_MODES.length].id;
    applyFxMode(next, notify);
    return next;
  }

  /* ---------- Smooth GPU-Safe Page Transitions ---------- */
  var navPending = false;
  var navSafety = null;

  function ensureCurtain() {
    var c = document.getElementById("bs-v5-p5-curtain");
    if (!c) {
      c = document.createElement("div");
      c.id = "bs-v5-p5-curtain";
      c.setAttribute("aria-hidden", "true");
      c.innerHTML =
        '<div class="bs-p5-curt-k" id="bs-p5-curt-lbl">ROUTING...</div>' +
        '<div class="bs-p5-curt-bar"><div class="bs-p5-curt-fill"></div></div>';
      document.body.appendChild(c);
    }
    return c;
  }

  function clearCurtain() {
    navPending = false;
    if (navSafety) { clearTimeout(navSafety); navSafety = null; }
    var c = document.getElementById("bs-v5-p5-curtain");
    if (c) c.classList.remove("is-active", "is-exit");
  }

  function dirOf(pathname) {
    var i = pathname.lastIndexOf("/");
    return i >= 0 ? pathname.slice(0, i + 1) : "/";
  }

  function resolveInternalPage(a) {
    if (!a) return null;
    if (a.hasAttribute("download")) return null;
    var tgt = (a.getAttribute("target") || "").toLowerCase();
    if (tgt && tgt !== "_self") return null;
    var raw = (a.getAttribute("href") || "").trim();
    if (!raw || raw.charAt(0) === "#" || /^(mailto:|tel:|javascript:|data:|blob:)/i.test(raw)) return null;
    var url;
    try { url = new URL(raw, window.location.href); } catch (e) { return null; }
    if (url.protocol !== window.location.protocol) return null;
    if (url.protocol !== "file:" && url.origin !== window.location.origin) return null;
    if (url.protocol === "file:" && dirOf(url.pathname) !== dirOf(window.location.pathname)) return null;
    if (!/\.html?$/i.test(url.pathname)) return null;
    if (url.pathname === window.location.pathname && url.search === window.location.search) return null;
    return url;
  }

  function playEnterTransition() {
    var flag = null;
    try {
      var raw = sessionStorage.getItem(NAV_KEY);
      if (raw) {
        sessionStorage.removeItem(NAV_KEY);
        flag = JSON.parse(raw);
      }
    } catch (e) {}
    if (!flag || !state.transitions || motionBlocked()) return;
    if (Date.now() - (flag.ts || 0) > 6000) return;

    var c = ensureCurtain();
    var lbl = document.getElementById("bs-p5-curt-lbl");
    if (lbl) lbl.textContent = "LOADED // " + String(flag.to || "PAGE").toUpperCase();
    c.style.transition = "none";
    c.classList.add("is-active");
    void c.offsetWidth;
    c.style.transition = "";
    setTimeout(function () {
      c.classList.add("is-exit");
      c.classList.remove("is-active");
      setTimeout(clearCurtain, 260);
    }, 35);
  }

  function navigateWithTransition(url) {
    if (navPending) return;
    if (!state.transitions || motionBlocked()) {
      window.location.href = url.href;
      return;
    }
    var fileName = (url.pathname.split("/").pop() || "PAGE").toUpperCase();
    navPending = true;
    try {
      sessionStorage.setItem(NAV_KEY, JSON.stringify({ to: fileName, ts: Date.now() }));
    } catch (e) {}
    var c = ensureCurtain();
    var lbl = document.getElementById("bs-p5-curt-lbl");
    if (lbl) lbl.textContent = "ROUTING // " + fileName;
    c.classList.remove("is-exit");
    void c.offsetWidth;
    c.classList.add("is-active");
    sfx("ping");
    setTimeout(function () {
      window.location.href = url.href;
    }, 190);
    navSafety = setTimeout(clearCurtain, 1400);
  }

  function bindTransitions() {
    document.addEventListener("click", function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
      if (!a) return;
      var url = resolveInternalPage(a);
      if (!url) return;
      e.preventDefault();
      navigateWithTransition(url);
    });
    window.addEventListener("pageshow", function (e) {
      if (e.persisted) clearCurtain();
    });
  }

  /* ---------- Live Client-Side Security Self-Audit ---------- */
  var lastAudit = null;

  function patchBlankLinks() {
    var patched = 0;
    document.querySelectorAll('a[target="_blank"]').forEach(function (a) {
      var rel = (a.getAttribute("rel") || "").toLowerCase().split(/\s+/).filter(Boolean);
      var changed = false;
      if (rel.indexOf("noopener") === -1) { rel.push("noopener"); changed = true; }
      if (rel.indexOf("noreferrer") === -1) { rel.push("noreferrer"); changed = true; }
      if (changed) {
        a.setAttribute("rel", rel.join(" "));
        patched++;
      }
    });
    return patched;
  }

  function runSecurityAudit() {
    var items = [];
    var score = 100;
    var page = (window.location.pathname.split("/").pop() || "index.html");

    // 1. Reverse tabnabbing (target="_blank" without noopener)
    var badBlank = [];
    document.querySelectorAll('a[target="_blank"]').forEach(function (a) {
      var rel = (a.getAttribute("rel") || "").toLowerCase();
      if (rel.indexOf("noopener") === -1) badBlank.push(a.getAttribute("href") || "(no href)");
    });
    if (badBlank.length === 0) {
      items.push({ status: "pass", title: "Reverse Tabnabbing (_blank)", detail: "All target=\"_blank\" links include noopener (or none present)." });
    } else {
      score -= Math.min(20, badBlank.length * 5);
      items.push({ status: "warn", title: "Reverse Tabnabbing (_blank)", detail: badBlank.length + " link(s) missing rel=\"noopener\": " + badBlank.slice(0, 4).join(", ") });
    }

    // 2. Inline event handlers (on*=)
    var inlineHandlers = 0;
    document.querySelectorAll("*").forEach(function (el) {
      if (!el.attributes) return;
      for (var i = 0; i < el.attributes.length; i++) {
        if (/^on[a-z]+$/i.test(el.attributes[i].name)) inlineHandlers++;
      }
    });
    if (inlineHandlers === 0) {
      items.push({ status: "pass", title: "Inline DOM Handlers (on*=)", detail: "Zero inline event handler attributes found." });
    } else {
      score -= Math.min(18, 6 + Math.floor(inlineHandlers / 5));
      items.push({ status: "warn", title: "Inline DOM Handlers (on*=)", detail: inlineHandlers + " attribute(s) detected (e.g. onclick=). Migrate before enforcing strict CSP without 'unsafe-inline'." });
    }

    // 3. Insecure http:// assets & external origins
    var httpAssets = [];
    var extHttps = [];
    var noSri = [];
    document.querySelectorAll("script[src], link[href], img[src]").forEach(function (el) {
      var attr = el.tagName === "LINK" ? "href" : "src";
      var val = (el.getAttribute(attr) || "").trim();
      if (!val || /w3\.org\/2000\/svg/i.test(val)) return;
      if (/^http:\/\//i.test(val)) {
        httpAssets.push(val);
      } else if (/^https:\/\//i.test(val)) {
        extHttps.push(val);
        if ((el.tagName === "SCRIPT" || (el.tagName === "LINK" && /stylesheet/i.test(el.getAttribute("rel") || ""))) && !el.getAttribute("integrity")) {
          noSri.push(val);
        }
      }
    });
    if (httpAssets.length === 0) {
      items.push({ status: "pass", title: "Mixed Content (http://)", detail: "No plaintext http:// scripts, styles, or images referenced." });
    } else {
      score -= 15;
      items.push({ status: "warn", title: "Mixed Content (http://)", detail: httpAssets.length + " insecure URL(s): " + httpAssets.slice(0, 3).join(", ") });
    }

    // 4. SRI on external HTTPS scripts/styles
    if (extHttps.length === 0) {
      items.push({ status: "pass", title: "Subresource Integrity (SRI)", detail: "100% local assets — zero third-party script/style dependencies." });
    } else if (noSri.length === 0) {
      items.push({ status: "pass", title: "Subresource Integrity (SRI)", detail: "All external HTTPS assets carry integrity attributes." });
    } else {
      score -= 10;
      items.push({ status: "warn", title: "Subresource Integrity (SRI)", detail: noSri.length + " external HTTPS asset(s) missing integrity=: " + noSri.slice(0, 2).join(", ") });
    }

    // 5. CSP & Referrer meta tags
    var hasCsp = !!document.querySelector('meta[http-equiv="Content-Security-Policy" i]');
    var hasRef = !!document.querySelector('meta[name="referrer" i]');
    if (hasCsp) {
      items.push({ status: "pass", title: "CSP Meta Policy", detail: "Content-Security-Policy meta tag present on page." });
    } else {
      score -= 10;
      items.push({ status: "info", title: "CSP Meta Policy", detail: "Not set on " + page + ". Add CSP headers at deploy time (GitHub Pages/Cloudflare) after removing inline handlers." });
    }
    if (hasRef) {
      items.push({ status: "pass", title: "Referrer Policy", detail: "Meta referrer policy configured." });
    } else {
      score -= 4;
      items.push({ status: "info", title: "Referrer Policy", detail: "No <meta name=\"referrer\" content=\"strict-origin-when-cross-origin\"> found." });
    }

    // 6. localStorage secret-like pattern scan (never leaks raw values)
    var suspectKeys = [];
    try {
      for (var k = 0; k < localStorage.length; k++) {
        var key = localStorage.key(k) || "";
        var val = localStorage.getItem(key) || "";
        if (/(password|passwd|api[_-]?key|secret|private[_-]?key|bearer)/i.test(key) ||
            /eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\./.test(val) ||
            /ghp_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}/.test(val)) {
          suspectKeys.push(key);
        }
      }
    } catch (e) {}
    if (suspectKeys.length === 0) {
      items.push({ status: "pass", title: "localStorage Secret Scan", detail: "No obvious tokens, API keys, or JWTs spotted across " + localStorage.length + " key(s)." });
    } else {
      score -= 15;
      items.push({ status: "warn", title: "localStorage Secret Scan", detail: "Check key(s): " + suspectKeys.join(", ") + " (values intentionally redacted)." });
    }

    // 7. Inline <script> sink count (honest static snapshot — cannot read external file:/// JS)
    var sinks = { innerHTML: 0, evalCall: 0, docWrite: 0, newFn: 0 };
    var inlineCount = 0;
    document.querySelectorAll("script:not([src])").forEach(function (sc) {
      inlineCount++;
      var txt = sc.textContent || "";
      sinks.innerHTML += (txt.match(/\.innerHTML\s*=/g) || []).length;
      sinks.evalCall  += (txt.match(/\beval\s*\(/g) || []).length;
      sinks.docWrite  += (txt.match(/document\.write\s*\(/g) || []).length;
      sinks.newFn     += (txt.match(/\bnew\s+Function\s*\(/g) || []).length;
    });
    var dangerCount = sinks.evalCall + sinks.docWrite + sinks.newFn;
    if (dangerCount > 0) score -= 12;
    items.push({
      status: dangerCount > 0 ? "warn" : "info",
      title: "Inline Script Sink Scan (" + inlineCount + " block(s))",
      detail: "innerHTML=" + sinks.innerHTML + " | eval=" + sinks.evalCall + " | document.write=" + sinks.docWrite + " | new Function=" + sinks.newFn + " (external .js skipped on file:/// CORS)."
    });

    // 8. Hosting context & frame checks
    if (window.location.protocol === "file:") {
      items.push({ status: "info", title: "Protocol Context (file:///)", detail: "Local offline build. HTTP headers (HSTS, X-Frame-Options, nosniff) apply once hosted over HTTPS." });
    } else if (window.location.protocol === "https:") {
      items.push({ status: "pass", title: "Protocol Context (HTTPS)", detail: "Served over encrypted HTTPS transport." });
    } else {
      score -= 10;
      items.push({ status: "warn", title: "Protocol Context (HTTP)", detail: "Non-encrypted origin detected — deploy over HTTPS." });
    }

    score = Math.max(0, Math.min(100, score));
    lastAudit = { page: page, score: score, date: new Date().toLocaleString(), items: items, badBlankCount: badBlank.length };
    return lastAudit;
  }

  function auditToMarkdown(rep) {
    var lines = [
      "# BlackStroke v5 Security Self-Audit (" + rep.page + ")",
      "- **Date:** " + rep.date,
      "- **Score:** " + rep.score + " / 100",
      "- **Origin:** `" + window.location.protocol + "`",
      "",
      "| Status | Check | Details |",
      "| :--- | :--- | :--- |"
    ];
    rep.items.forEach(function (it) {
      lines.push("| " + it.status.toUpperCase() + " | " + it.title + " | " + it.detail.replace(/\|/g, "\\|") + " |");
    });
    return lines.join("\n") + "\n";
  }

  /* ---------- Easter Eggs ---------- */
  function showBanner(text, ms) {
    if (motionBlocked()) return;
    var el = document.getElementById("bs-v5-p5-banner");
    if (!el) {
      el = document.createElement("div");
      el.id = "bs-v5-p5-banner";
      el.setAttribute("role", "status");
      document.body.appendChild(el);
    }
    el.textContent = text;
    el.classList.add("is-vis");
    setTimeout(function () {
      if (el) el.classList.remove("is-vis");
    }, ms || 2800);
  }

  function unlockEgg(id, customTitle, customMsg) {
    var def = EGGS.find(function (e) { return e.id === id; });
    if (!def) return false;
    var isNew = !state.eggs[id];
    if (isNew) {
      state.eggs[id] = Date.now();
      saveState();
      var b = bus();
      if (b && b.ops && typeof b.ops.awardXp === "function") {
        b.ops.awardXp(def.xp, "Secret discovered: " + def.title, "p5_egg_" + id, false);
      }
      if (b && b.emp) b.emp();
    }
    toast(customTitle || ("EASTER EGG // " + def.title), customMsg || (isNew ? ("Unlocked! +" + def.xp + " XP") : "Already discovered."), "xp", 3200);
    sfx("chime");
    if (activeTab === "eggs" && isOpen()) renderEggsTab();
    return isNew;
  }

  function showCredits() {
    var b = bus();
    if (b && b.term && b.term.print) {
      b.term.print("=== TEAM BLACKSTROKE // V5.5 MANIFEST ===", "t-hi");
      b.term.print("  Base      : Karachi, PK", "t-info");
      b.term.print("  Operators : Ali Mohammad Rajput | Muhammad Subhan | Abdullah Masood | Poorab Kumar Rathi", "t-accent");
      b.term.print("  Stack     : P1 Constellation -> P2 Shell -> P3 Intel -> P4 Ops -> P5 Final", "t-ok");
      b.term.print("  Perf      : Batched canvas + Turbo v3 (60 FPS locked)", "t-muted");
    }
    showBanner("TEAM BLACKSTROKE // V5.5 BUILD COMPLETE", 3000);
    unlockEgg("credits_run", "CREDITS // V5.5", "All 5 phases deployed. Respect, operator.");
  }

  /* ---------- UI Drawer ---------- */
  var activeTab = "fx";

  function isOpen() {
    var bg = document.getElementById("bs-v5-p5-bg");
    return !!(bg && bg.classList.contains("is-open"));
  }
  function updatePill() {
    var lbl = document.getElementById("bs-p5-pill-mode");
    if (lbl) lbl.textContent = state.fx.toUpperCase();
  }
  function openP5(tab) {
    ensureUi();
    var b = bus();
    if (b && b.ops && typeof b.ops.close === "function") b.ops.close();
    var bg = document.getElementById("bs-v5-p5-bg");
    if (!bg) return;
    if (tab) activeTab = tab;
    switchTab(activeTab);
    bg.classList.add("is-open");
    sfx("lock");
  }
  function closeP5() {
    var bg = document.getElementById("bs-v5-p5-bg");
    if (bg) bg.classList.remove("is-open");
    sfx("key");
  }
  function toggleP5(tab) {
    if (isOpen()) {
      if (tab && tab !== activeTab) switchTab(tab);
      else closeP5();
    } else {
      openP5(tab || activeTab);
    }
  }
  function switchTab(t) {
    activeTab = t;
    document.querySelectorAll(".bs-p5-tab").forEach(function (b) {
      b.classList.toggle("is-active", b.getAttribute("data-p5tab") === t);
    });
    document.querySelectorAll(".bs-p5-pane").forEach(function (p) {
      p.classList.toggle("is-active", p.getAttribute("data-p5pane") === t);
    });
    if (t === "fx") renderFxTab();
    else if (t === "audit") renderAuditTab();
    else if (t === "eggs") renderEggsTab();
    else if (t === "sys") renderSysTab();
  }

  function renderFxTab() {
    var pane = document.querySelector('.bs-p5-pane[data-p5pane="fx"]');
    if (!pane) return;
    var cards = FX_MODES.map(function (m) {
      return '<button type="button" class="bs-p5-fx-card' + (state.fx === m.id ? ' is-active' : '') + '" data-p5fx="' + m.id + '">' +
               '<div class="bs-p5-fx-name">' + escHtml(m.label) + '</div>' +
               '<div class="bs-p5-fx-desc">' + escHtml(m.desc) + '</div>' +
             '</button>';
    }).join("");
    pane.innerHTML =
      '<div class="bs-p5-label">TACTICAL FX OVERLAYS (60 FPS STATIC)</div>' +
      '<div class="bs-p5-fx-grid">' + cards + '</div>' +
      '<div class="bs-p5-label" style="margin-top:4px;">NAVIGATION POLISH</div>' +
      '<div class="bs-p5-toggle-box">' +
        '<div><strong>Page Transitions</strong><div style="font-size:0.57rem;color:rgba(255,255,255,0.52);">GPU transform/opacity route curtain between HTML pages.</div></div>' +
        '<button type="button" class="bs-p5-btn' + (state.transitions ? ' is-active' : '') + '" id="bs-p5-trans-btn">' + (state.transitions ? 'ON' : 'OFF') + '</button>' +
      '</div>' +
      '<div class="bs-p5-row" style="margin-top:4px;">' +
        '<button type="button" class="bs-p5-btn" id="bs-p5-emp-btn">FIRE EMP</button>' +
        '<button type="button" class="bs-p5-btn" id="bs-p5-cred-btn">CREDITS</button>' +
      '</div>';

    pane.querySelectorAll("[data-p5fx]").forEach(function (btn) {
      btn.addEventListener("click", function () { applyFxMode(btn.getAttribute("data-p5fx"), true); });
    });
    document.getElementById("bs-p5-trans-btn").addEventListener("click", function () {
      state.transitions = !state.transitions;
      saveState();
      renderFxTab();
      toast("TRANSITIONS // " + (state.transitions ? "ON" : "OFF"), "Route curtain updated.", "", 1800);
    });
    document.getElementById("bs-p5-emp-btn").addEventListener("click", function () {
      var b = bus(); if (b && b.emp) b.emp();
    });
    document.getElementById("bs-p5-cred-btn").addEventListener("click", showCredits);
  }

  function renderAuditTab() {
    var pane = document.querySelector('.bs-p5-pane[data-p5pane="audit"]');
    if (!pane) return;
    var rep = lastAudit || runSecurityAudit();
    var listHtml = rep.items.map(function (it) {
      return '<div class="bs-p5-audit-item is-' + it.status + '">' +
               '<div class="bs-p5-audit-top"><span>' + escHtml(it.title) + '</span><span class="bs-p5-audit-st">' + it.status.toUpperCase() + '</span></div>' +
               '<div class="bs-p5-audit-detail">' + escHtml(it.detail) + '</div>' +
             '</div>';
    }).join("");

    pane.innerHTML =
      '<div class="bs-p5-score-box">' +
        '<div><div class="bs-p5-label">HARDENING SCORE (' + escHtml(rep.page) + ')</div><div style="font-size:0.57rem;color:rgba(255,255,255,0.52);">Scanned ' + escHtml(rep.date) + '</div></div>' +
        '<div class="bs-p5-score-num">' + rep.score + '/100</div>' +
      '</div>' +
      '<div class="bs-p5-row">' +
        '<button type="button" class="bs-p5-btn is-primary" id="bs-p5-aud-run">RE-SCAN</button>' +
        '<button type="button" class="bs-p5-btn" id="bs-p5-aud-fix">PATCH _BLANK</button>' +
        '<button type="button" class="bs-p5-btn" id="bs-p5-aud-copy">COPY .MD</button>' +
        '<button type="button" class="bs-p5-btn" id="bs-p5-aud-dl">SAVE .MD</button>' +
      '</div>' +
      listHtml;

    document.getElementById("bs-p5-aud-run").addEventListener("click", function () {
      runSecurityAudit(); renderAuditTab(); sfx("ping");
    });
    document.getElementById("bs-p5-aud-fix").addEventListener("click", function () {
      var n = patchBlankLinks();
      runSecurityAudit();
      renderAuditTab();
      toast("AUDIT // PATCHED", n ? ("Added noopener noreferrer to " + n + " link(s).") : "All _blank links already safe.", "", 2200);
    });
    document.getElementById("bs-p5-aud-copy").addEventListener("click", function () {
      copyStr(auditToMarkdown(rep), "Audit report copied as Markdown.");
    });
    document.getElementById("bs-p5-aud-dl").addEventListener("click", function () {
      downloadFile("blackstroke-audit-" + rep.page.replace(/\.html?$/i, "") + "-" + todayStr() + ".md", auditToMarkdown(rep), "text/markdown");
    });
  }

  function renderEggsTab() {
    var pane = document.querySelector('.bs-p5-pane[data-p5pane="eggs"]');
    if (!pane) return;
    var found = EGGS.filter(function (e) { return !!state.eggs[e.id]; }).length;
    var cards = EGGS.map(function (e) {
      var ok = !!state.eggs[e.id];
      return '<div class="bs-p5-egg-card' + (ok ? ' is-found' : '') + '">' +
               '<div class="bs-p5-egg-top"><span>' + escHtml(e.title) + '</span><span>' + (ok ? 'UNLOCKED' : ('+' + e.xp + ' XP')) + '</span></div>' +
               '<div class="bs-p5-egg-d">' + escHtml(e.hint) + '</div>' +
             '</div>';
    }).join("");
    pane.innerHTML =
      '<div class="bs-p5-score-box">' +
        '<div><div class="bs-p5-label">SECRET DISCOVERIES</div><div style="font-size:0.58rem;color:rgba(255,255,255,0.55);">Cross-page synced with Phase 4 XP.</div></div>' +
        '<div class="bs-p5-score-num">' + found + '/' + EGGS.length + '</div>' +
      '</div>' +
      cards +
      '<div class="bs-p5-row" style="margin-top:2px;">' +
        '<button type="button" class="bs-p5-btn is-primary" id="bs-p5-clue-btn">COPY CTF CLUE</button>' +
        '<button type="button" class="bs-p5-btn" id="bs-p5-open-ctf">OPEN TOOLKIT</button>' +
      '</div>';

    document.getElementById("bs-p5-clue-btn").addEventListener("click", function () {
      copyStr(getClueB64(), "Base64 clue copied — decode via Ops Deck -> Base64!");
    });
    document.getElementById("bs-p5-open-ctf").addEventListener("click", function () {
      var b = bus();
      if (b && b.ops && typeof b.ops.open === "function") {
        closeP5();
        b.ops.open("ctf");
      }
    });
  }

  function renderSysTab() {
    var pane = document.querySelector('.bs-p5-pane[data-p5pane="sys"]');
    if (!pane) return;
    var b = bus() || {};
    var mods = b.modules || {};
    var fps = typeof b.getFps === "function" ? b.getFps() : "--";
    var dms = typeof b.getDrawMs === "function" ? b.getDrawMs() : "--";
    var turboMode = (b.perf && typeof b.perf.getMode === "function") ? b.perf.getMode().toUpperCase() : (document.documentElement.classList.contains("bs-perf-turbo") ? "ON" : "OFF");
    var canvases = document.querySelectorAll("canvas").length;
    var activeCanvas = Array.from(document.querySelectorAll("canvas")).filter(function (c) {
      return window.getComputedStyle(c).display !== "none";
    }).length;

    function cell(k, v, cls) {
      return '<div class="bs-p5-sys-cell"><span>' + escHtml(k) + '</span><strong class="' + (cls || "") + '">' + escHtml(v) + '</strong></div>';
    }

    pane.innerHTML =
      '<div class="bs-p5-label">MODULE HEALTH (V5.5)</div>' +
      '<div class="bs-p5-sys-grid">' +
        cell("PHASE 1 (FX)", mods.p1 ? "ONLINE" : "MISSING", mods.p1 ? "is-ok" : "is-warn") +
        cell("PHASE 2 (SHELL)", b.term ? "ONLINE" : "MISSING", b.term ? "is-ok" : "is-warn") +
        cell("PHASE 4 (OPS)", mods.p4 ? "ONLINE" : "MISSING", mods.p4 ? "is-ok" : "is-warn") +
        cell("PHASE 5 (FINAL)", "ONLINE", "is-ok") +
        cell("LIVE FPS", fps + " FPS (" + dms + " ms)", (fps >= 50 || fps === "--") ? "is-ok" : "is-warn") +
        cell("TURBO MODE", turboMode, turboMode !== "OFF" ? "is-ok" : "is-warn") +
        cell("CANVASES", activeCanvas + " active / " + canvases + " DOM", activeCanvas <= 1 ? "is-ok" : "is-warn") +
        cell("VIEWPORT / DPR", window.innerWidth + "x" + window.innerHeight + " @ " + (window.devicePixelRatio || 1) + "x", "") +
      '</div>' +
      '<div class="bs-p5-label" style="margin-top:4px;">BUILD MANIFEST</div>' +
      '<div class="bs-p5-audit-item is-info">' +
        '<div class="bs-p5-audit-top"><span>TEAM BLACKSTROKE</span><span class="bs-p5-audit-st">READY</span></div>' +
        '<div class="bs-p5-audit-detail">Origin: ' + escHtml(window.location.protocol) + ' | Page: ' + escHtml(window.location.pathname.split("/").pop() || "index.html") + ' | LocalStorage keys: ' + localStorage.length + '</div>' +
      '</div>' +
      '<div class="bs-p5-row">' +
        '<button type="button" class="bs-p5-btn is-primary" id="bs-p5-sys-ref">REFRESH</button>' +
        '<button type="button" class="bs-p5-btn" id="bs-p5-sys-cred">SHOW CREDITS</button>' +
      '</div>';

    document.getElementById("bs-p5-sys-ref").addEventListener("click", renderSysTab);
    document.getElementById("bs-p5-sys-cred").addEventListener("click", showCredits);
  }

  function ensureUi() {
    ensureOverlay();
    if (!document.getElementById("bs-v5-p5-pill")) {
      var pill = document.createElement("button");
      pill.type = "button";
      pill.id = "bs-v5-p5-pill";
      pill.title = "Open Phase 5 Final Deck (Alt+P)";
      pill.innerHTML =
        '<span class="bs-p5-pill-tag">P5</span>' +
        '<span class="bs-p5-pill-sep">&middot;</span>' +
        '<span id="bs-p5-pill-mode">' + escHtml(state.fx.toUpperCase()) + '</span>';
      pill.addEventListener("click", function (e) { e.stopPropagation(); toggleP5(); });
      document.body.appendChild(pill);
    }

    if (!document.getElementById("bs-v5-p5-bg")) {
      var bg = document.createElement("div");
      bg.id = "bs-v5-p5-bg";
      bg.innerHTML =
        '<aside id="bs-v5-p5-drawer" role="dialog" aria-modal="false" aria-label="BlackStroke Phase 5 Deck">' +
          '<div class="bs-p5-hdr">' +
            '<div class="bs-p5-hdr-title"><span class="bs-p5-dot"></span>TACTICAL DECK // PHASE 5</div>' +
            '<div class="bs-p5-hdr-right">' +
              '<span class="bs-p5-kbd">ALT+P</span>' +
              '<button type="button" class="bs-p5-btn" id="bs-p5-close">ESC</button>' +
            '</div>' +
          '</div>' +
          '<div class="bs-p5-tabs">' +
            '<button type="button" class="bs-p5-tab is-active" data-p5tab="fx">FX</button>' +
            '<button type="button" class="bs-p5-tab" data-p5tab="audit">AUDIT</button>' +
            '<button type="button" class="bs-p5-tab" data-p5tab="eggs">EGGS</button>' +
            '<button type="button" class="bs-p5-tab" data-p5tab="sys">SYS</button>' +
          '</div>' +
          '<div class="bs-p5-body">' +
            '<div class="bs-p5-pane is-active" data-p5pane="fx"></div>' +
            '<div class="bs-p5-pane" data-p5pane="audit"></div>' +
            '<div class="bs-p5-pane" data-p5pane="eggs"></div>' +
            '<div class="bs-p5-pane" data-p5pane="sys"></div>' +
          '</div>' +
        '</aside>';
      document.body.appendChild(bg);

      bg.addEventListener("click", function (e) { if (e.target === bg) closeP5(); });
      document.getElementById("bs-p5-close").addEventListener("click", closeP5);
      bg.querySelectorAll("[data-p5tab]").forEach(function (b) {
        b.addEventListener("click", function () { switchTab(b.getAttribute("data-p5tab")); sfx("key"); });
      });
    }
  }

  /* ---------- Hotkeys, Easter Egg Listeners & Cross-Tab Sync ---------- */
  function bindListeners() {
    var konami = ["arrowup","arrowup","arrowdown","arrowdown","arrowleft","arrowright","arrowleft","arrowright","b","a"];
    var kIdx = 0;
    var typeBuf = "";

    document.addEventListener("keydown", function (e) {
      if (e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && e.key.toLowerCase() === "p") {
        e.preventDefault();
        toggleP5();
        return;
      }
      if (e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey && e.key.toLowerCase() === "c") {
        e.preventDefault();
        showCredits();
        return;
      }
      if (e.key === "Escape" && isOpen()) {
        e.stopPropagation();
        closeP5();
        return;
      }

      var tgt = e.target;
      var tag = (tgt && tgt.tagName) || "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (tgt && tgt.isContentEditable)) return;
      var term = document.getElementById("bs-v5-term");
      if (term && term.classList.contains("is-open")) return;

      var keyLow = String(e.key || "").toLowerCase();
      if (keyLow === konami[kIdx]) {
        kIdx++;
        if (kIdx === konami.length) {
          kIdx = 0;
          showBanner("KONAMI // COSMETIC OVERRIDE ENGAGED", 3200);
          unlockEgg("konami", "KONAMI // UNLOCKED", "Old-school squad respect (+40 XP).");
        }
      } else {
        kIdx = (keyLow === konami[0]) ? 1 : 0;
      }

      if (!e.ctrlKey && !e.altKey && !e.metaKey && keyLow.length === 1 && /[a-z]/.test(keyLow)) {
        typeBuf = (typeBuf + keyLow).slice(-12);
        if (typeBuf.indexOf("blackstroke") !== -1) {
          typeBuf = "";
          showBanner("SQUAD ONLINE // ALI · SUBHAN · ABDULLAH · POORAB", 3200);
          unlockEgg("squad_type", "CALLSIGN // BLACKSTROKE", "Core four acknowledged (+25 XP).");
        }
      }
    }, true);

    // 5x rapid click on HUD badge (#bs-v5-hud-badge) excluding #bs-v5-pulse-btn
    var taps = [];
    document.addEventListener("click", function (e) {
      if (!e.target || !e.target.closest) return;
      if (e.target.closest("#bs-v5-pulse-btn")) return;
      if (!e.target.closest("#bs-v5-hud-badge")) return;
      var now = Date.now();
      taps = taps.filter(function (t) { return now - t < 2200; });
      taps.push(now);
      if (taps.length >= 5) {
        taps = [];
        var nxt = cycleFxMode(false);
        unlockEgg("badge_tap", "OVERCLOCK // 5x TAP", "FX cycled -> " + nxt.toUpperCase() + " (+20 XP).");
      }
    });

    window.addEventListener("storage", function (e) {
      if (e.key === STATE_KEY && e.newValue) {
        state = loadState();
        applyFxMode(state.fx, false);
        if (activeTab === "eggs" && isOpen()) renderEggsTab();
      }
    });
  }

  /* ---------- Terminal Commands ---------- */
  var termTries = 0;
  function registerTerm() {
    var b = bus();
    if (!b || !b.term || typeof b.term.registerCmd !== "function") {
      if (termTries < 30) { termTries++; setTimeout(registerTerm, 150); }
      return;
    }

    b.term.registerCmd("p5", "Open Phase 5 Deck: p5 [fx|audit|eggs|sys]", function (args) {
      var sub = (args[0] || "fx").toLowerCase();
      var tab = (sub === "audit" || sub === "eggs" || sub === "sys") ? sub : "fx";
      b.term.close();
      openP5(tab);
    });

    b.term.registerCmd("fxmode", "Set tactical FX overlay: fxmode [default|scanline|nvg|amber|redalert|blueprint]", function (args) {
      var id = (args[0] || "").toLowerCase();
      if (!id) {
        b.term.print("Active FX: " + state.fx + "  |  Options: " + FX_MODES.map(function (m) { return m.id; }).join(", "), "t-info");
        return;
      }
      if (!FX_MODES.some(function (m) { return m.id === id; })) {
        b.term.print("Unknown FX mode '" + id + "'.", "t-err");
        return;
      }
      applyFxMode(id, true);
      b.term.print("FX MODE -> " + id.toUpperCase(), "t-ok");
    });

    b.term.registerCmd("transitions", "Toggle smooth page transitions: transitions [on|off]", function (args) {
      var a = (args[0] || "").toLowerCase();
      if (a === "on") state.transitions = true;
      else if (a === "off") state.transitions = false;
      else state.transitions = !state.transitions;
      saveState();
      if (activeTab === "fx" && isOpen()) renderFxTab();
      b.term.print("PAGE TRANSITIONS: " + (state.transitions ? "ON" : "OFF"), state.transitions ? "t-ok" : "t-warn");
    });

    b.term.registerCmd("audit", "Live security self-audit: audit [fixlinks]", function (args) {
      if ((args[0] || "").toLowerCase() === "fixlinks") {
        var n = patchBlankLinks();
        b.term.print("Patched " + n + " target=\"_blank\" link(s) with noopener noreferrer.", "t-ok");
      }
      var rep = runSecurityAudit();
      b.term.print("=== SECURITY AUDIT (" + rep.page + ") : " + rep.score + "/100 ===", "t-hi");
      rep.items.forEach(function (it) {
        var cls = it.status === "pass" ? "t-ok" : (it.status === "warn" ? "t-warn" : "t-info");
        b.term.print("  [" + it.status.toUpperCase() + "] " + it.title + " — " + it.detail, cls);
      });
    });

    b.term.registerCmd("eggs", "Show Phase 5 Easter Egg progress & hints", function () {
      var found = EGGS.filter(function (e) { return !!state.eggs[e.id]; }).length;
      b.term.print("=== EASTER EGGS (" + found + "/" + EGGS.length + ") ===", "t-hi");
      EGGS.forEach(function (e) {
        var ok = !!state.eggs[e.id];
        b.term.print("  [" + (ok ? "X" : " ") + "] " + e.title + " — " + e.hint, ok ? "t-ok" : "t-muted");
      });
    });

    b.term.registerCmd("clue", "Reveal the Phase 5 Base64 CTF clue", function () {
      b.term.print("ENCRYPTED CLUE (Base64): " + getClueB64(), "t-accent");
      b.term.print("Hint: run 'ctf b64d <clue>' then 'redeem <flag>'", "t-muted");
    });

    b.term.registerCmd("redeem", "Submit a secret flag: redeem BS{...}", function (args) {
      var guess = (args.join(" ") || "").trim();
      if (!guess) { b.term.print("Usage: redeem BS{...}", "t-warn"); return; }
      if (guess === getSecretFlag()) {
        b.term.print("FLAG ACCEPTED: " + guess, "t-ok");
        unlockEgg("flag_hunt", "FLAG // ACCEPTED", "Clean decode, operator (+50 XP).");
      } else {
        b.term.print("REJECTED: invalid flag.", "t-err");
      }
    });

    b.term.registerCmd("sudo", "Request elevated privileges", function (args) {
      var cmd = args.join(" ");
      if (/rm\s+-rf\s+\//i.test(cmd)) {
        b.term.print("Relax — filesystem is virtual. Nice try though.", "t-warn");
      } else {
        b.term.print("operator is not in the sudoers file. This incident will be logged to /dev/null.", "t-err");
      }
      unlockEgg("sudo_try", "SUDO // DENIED", "Classic reflex (+20 XP).");
    });

    b.term.registerCmd("credits", "Display BlackStroke v5.5 build manifest & credits", function () {
      showCredits();
    });
  }

  function registerApi() {
    window.BS5 = window.BS5 || {};
    window.BS5.modules = window.BS5.modules || {};
    window.BS5.modules.p5 = true;
    window.BS5.final = {
      open: openP5,
      close: closeP5,
      toggle: toggleP5,
      setFx: applyFxMode,
      cycleFx: cycleFxMode,
      runAudit: runSecurityAudit,
      patchBlankLinks: patchBlankLinks,
      getState: function () { return JSON.parse(JSON.stringify(state)); },
      unlockEgg: unlockEgg
    };
  }

  function init() {
    applyFxMode(state.fx, false);
    ensureUi();
    bindTransitions();
    playEnterTransition();
    bindListeners();
    registerTerm();
    registerApi();
    setTimeout(function () {
      void 0; /* boot toast muted */
    }, 4100);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { setTimeout(init, 100); });
  } else {
    setTimeout(init, 100);
  }
})();