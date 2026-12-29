(function () {
  "use strict";

  var isCoarse = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var GLYPHS = "0123456789ABCDEF/#*X";

  function safeGet(k, d) { try { var v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } }
  function safeSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function safeSessGet(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function safeSessSet(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }

  var sfxOn = safeGet("bs_v4_sfx", "0") === "1";
  var stealthOn = safeGet("bs_v4_stealth", "0") === "1";
  if (stealthOn) document.documentElement.classList.add("bs-stealth");

  /* Built-in Zero-Dependency Web Audio Synth SFX */
  var actx = null;
  function tone(freq, endFreq, dur, type, vol) {
    if (!sfxOn) return;
    try {
      if (!actx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        actx = new AC();
      }
      if (actx.state === "suspended") actx.resume();
      var now = actx.currentTime;
      var osc = actx.createOscillator();
      var gain = actx.createGain();
      osc.type = type || "triangle";
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq && endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);
      gain.gain.setValueAtTime(vol || 0.035, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(actx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch (e) {}
  }
  var SFX = {
    tick: function () { tone(1180, 920, 0.028, "sine", 0.016); },
    click: function () { tone(620, 240, 0.06, "triangle", 0.032); },
    open: function () { tone(320, 880, 0.11, "triangle", 0.03); },
    theme: function () { tone(140, 520, 0.24, "sawtooth", 0.022); setTimeout(function () { tone(660, 220, 0.18, "triangle", 0.024); }, 65); },
    boot: function () { tone(180, 740, 0.28, "triangle", 0.028); }
  };

  function loadFonts() {
    if (document.getElementById("bs-v4-fonts")) return;
    var link = document.createElement("link");
    link.id = "bs-v4-fonts";
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@500;600;700&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;600;700;800&display=swap";
    document.head.appendChild(link);
  }

  function tagPage() {
    if (!document.body) return;
    var p = (window.location.pathname.split("/").pop() || "index.html").toLowerCase();
    var slug = p.replace(/\.html?$/, "").replace(/[^a-z0-9_-]/g, "") || "index";
    document.body.classList.add("bs-page-" + slug);
  }

  /* Mount Hex Mesh, Horizon Grid, Scanlines, Scroll Laser & Side Altitude Rails */
  function mountAtmosphere() {
    var isLearn = document.body.classList.contains("bs-page-learn");
    if (!isLearn) {
      ["bs-v4-hex", "bs-v4-horizon", "bs-v4-scan"].forEach(function (id) {
        if (!document.getElementById(id)) {
          var d = document.createElement("div");
          d.id = id;
          d.setAttribute("aria-hidden", "true");
          document.body.appendChild(d);
        }
      });
      if (!document.getElementById("bs-v4-progress")) {
        var bar = document.createElement("div");
        bar.id = "bs-v4-progress";
        bar.setAttribute("aria-hidden", "true");
        document.body.appendChild(bar);
      }
      if (!document.getElementById("bs-v4-rail-l")) {
        var rl = document.createElement("div");
        rl.id = "bs-v4-rail-l";
        rl.className = "bs-v4-rail";
        rl.setAttribute("aria-hidden", "true");
        rl.innerHTML = '<span>BS</span><div class="bs-v4-rail-line"><span class="bs-v4-rail-pip" id="bs-rail-pip-l"></span></div><span id="bs-rail-pct">00</span>';
        document.body.appendChild(rl);
      }
      if (!document.getElementById("bs-v4-rail-r")) {
        var rr = document.createElement("div");
        rr.id = "bs-v4-rail-r";
        rr.className = "bs-v4-rail";
        rr.setAttribute("aria-hidden", "true");
        rr.innerHTML = '<span>V4</span><div class="bs-v4-rail-line"><span class="bs-v4-rail-pip" id="bs-rail-pip-r"></span></div><span>PK</span>';
        document.body.appendChild(rr);
      }
      function updScrollHUD() {
        var maxDoc = document.documentElement.scrollHeight - window.innerHeight;
        var pct = maxDoc > 4 ? Math.min(100, Math.max(0, (window.scrollY / maxDoc) * 100)) : 0;
        var pBar = document.getElementById("bs-v4-progress");
        var pl = document.getElementById("bs-rail-pip-l");
        var pr = document.getElementById("bs-rail-pip-r");
        var pp = document.getElementById("bs-rail-pct");
        if (pBar) pBar.style.width = pct.toFixed(1) + "%";
        if (pl) pl.style.top = pct.toFixed(1) + "%";
        if (pr) pr.style.top = pct.toFixed(1) + "%";
        if (pp) pp.textContent = String(Math.round(pct)).padStart(2, "0");
      }
      window.addEventListener("scroll", updScrollHUD, { passive: true });
      updScrollHUD();
    }
  }

  /* Auto-measured spacer below fixed floating navbar */
  function syncNavSpacer() {
    var hdr = document.getElementById("siteHeader");
    if (!hdr || !hdr.parentNode) return;
    var sp = document.getElementById("bs-nav-spacer");
    if (!sp) {
      sp = document.createElement("div");
      sp.id = "bs-nav-spacer";
      sp.setAttribute("aria-hidden", "true");
      hdr.parentNode.insertBefore(sp, hdr.nextSibling);
    }
    var h = Math.ceil(hdr.getBoundingClientRect().height + 22);
    if (h < 72) h = 84;
    sp.style.height = h + "px";
    sp.style.flex = "0 0 " + h + "px";
  }

  /* Theme-Shift Shockwave Ripple */
  function fireThemeRipple(x, y) {
    if (reduceMotion || stealthOn) return;
    setTimeout(function () {
      var r = document.createElement("div");
      r.className = "bs-v4-ripple";
      r.style.left = (typeof x === "number" ? x : window.innerWidth / 2) + "px";
      r.style.top = (typeof y === "number" ? y : window.innerHeight / 2) + "px";
      document.body.appendChild(r);
      SFX.theme();
      setTimeout(function () { if (r.parentNode) r.parentNode.removeChild(r); }, 680);
    }, 18);
  }

  function applyThemeName(val, x, y) {
    var sel = document.querySelector("#siteHeader .theme-sel");
    if (sel) {
      var opts = Array.from(sel.options);
      var match = opts.find(function (o) {
        return o.value.toLowerCase() === val.toLowerCase() || o.text.toLowerCase().indexOf(val.toLowerCase()) !== -1;
      });
      if (match) {
        sel.value = match.value;
        sel.dispatchEvent(new Event("change", { bubbles: true }));
        return;
      }
    }
    document.documentElement.setAttribute("data-theme", val);
    fireThemeRipple(x, y);
  }

  function bindThemeShockwave() {
    var sel = document.querySelector("#siteHeader .theme-sel");
    if (!sel || sel.getAttribute("data-bs-ripple") === "1") return;
    sel.setAttribute("data-bs-ripple", "1");
    sel.addEventListener("change", function () {
      var rc = sel.getBoundingClientRect();
      fireThemeRipple(rc.left + rc.width / 2, rc.top + rc.height / 2);
    });
  }

  /* Compact Bottom-Right Floating Tactical HUD Dock */
  function mountHudDock() {
    if (document.getElementById("bs-v4-dock")) return;
    var dock = document.createElement("div");
    dock.id = "bs-v4-dock";
    dock.innerHTML =
      '<span class="bs-dk-clock" id="bs-dk-clock">PKT --:--:--</span>' +
      '<button type="button" class="bs-dk-btn' + (sfxOn ? ' is-on' : '') + '" id="bs-dk-sfx" title="Toggle UI Synth SFX">' + (sfxOn ? 'SFX: ON' : 'SFX: OFF') + '</button>' +
      '<button type="button" class="bs-dk-btn" id="bs-dk-cmd" title="Command Palette (Ctrl+K)">CTRL+K</button>' +
      '<button type="button" class="bs-dk-btn" id="bs-dk-top" title="Scroll to top">&#9650;</button>';
    document.body.appendChild(dock);

    function tick() {
      var el = document.getElementById("bs-dk-clock");
      if (!el) return;
      var now = new Date();
      try {
        el.textContent = "PKT " + now.toLocaleTimeString("en-GB", { hour12: false, timeZone: "Asia/Karachi" });
      } catch (e) {
        el.textContent = now.toTimeString().slice(0, 8);
      }
    }
    tick();
    setInterval(tick, 1000);

    document.getElementById("bs-dk-sfx").addEventListener("click", function () {
      sfxOn = !sfxOn;
      safeSet("bs_v4_sfx", sfxOn ? "1" : "0");
      this.classList.toggle("is-on", sfxOn);
      this.textContent = sfxOn ? "SFX: ON" : "SFX: OFF";
      if (sfxOn) SFX.open();
    });
    document.getElementById("bs-dk-cmd").addEventListener("click", function () {
      openCommandPalette();
    });
    document.getElementById("bs-dk-top").addEventListener("click", function () {
      SFX.click();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  /* Trailing Cursor Targeting Reticle (Desktop Fine Pointer) */
  function mountCursorReticle() {
    if (isCoarse || reduceMotion) return;
    if (document.getElementById("bs-v4-cursor")) return;
    var cur = document.createElement("div");
    cur.id = "bs-v4-cursor";
    cur.setAttribute("aria-hidden", "true");
    var isIdx = document.body.classList.contains("bs-page-index");
    if (isIdx) {
      var co = document.createElement("span");
      co.id = "bs-v4-coords";
      cur.appendChild(co);
    }
    document.body.appendChild(cur);

    var tx = -100, ty = -100, cx = -100, cy = -100, vis = false;
    var coEl = document.getElementById("bs-v4-coords");

    document.addEventListener("pointermove", function (e) {
      tx = e.clientX; ty = e.clientY;
      if (!vis) { cx = tx; cy = ty; vis = true; cur.classList.add("is-vis"); }
      var locked = e.target && e.target.closest && e.target.closest("a, button, select, .bs-v4-roster, .bs-v4-ctf, .bs-v4-stat, .bs-lh-ch-item, .bs-fx-q-opt");
      cur.classList.toggle("is-lock", !!locked);
      if (coEl) coEl.textContent = "X:" + Math.round(tx) + " Y:" + Math.round(ty);
    }, { passive: true });
    document.addEventListener("pointerleave", function () { vis = false; cur.classList.remove("is-vis"); });

    function loop() {
      var dx = tx - cx, dy = ty - cy;
      if (Math.abs(dx) > 0.15 || Math.abs(dy) > 0.15) {
        cx += dx * 0.22;
        cy += dy * 0.22;
        cur.style.transform = "translate3d(" + cx.toFixed(1) + "px, " + cy.toFixed(1) + "px, 0)";
      }
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }

  /* Fast Cyber Boot Curtain (Once per tab session on index.html) */
  function playBootSequence(force) {
    if (reduceMotion) return;
    if (!force) {
      if (!document.body.classList.contains("bs-page-index")) return;
      if (safeSessGet("bs_v4_booted") === "1") return;
    }
    safeSessSet("bs_v4_booted", "1");
    var old = document.getElementById("bs-v4-boot");
    if (old && old.parentNode) old.parentNode.removeChild(old);

    var wrap = document.createElement("div");
    wrap.id = "bs-v4-boot";
    wrap.innerHTML =
      '<div class="bs-boot-crest"><span>BS</span></div>' +
      '<div class="bs-boot-title">BLACK <b>STROKE</b></div>' +
      '<div class="bs-boot-bar"><div class="bs-boot-fill" id="bs-boot-fill"></div></div>' +
      '<div class="bs-boot-log" id="bs-boot-log">INITIALIZING BLACK-SITE OS v4.0</div>' +
      '<div class="bs-boot-hint">CLICK OR PRESS ANY KEY TO SKIP</div>';
    document.body.appendChild(wrap);
    SFX.boot();

    var fill = document.getElementById("bs-boot-fill");
    var log = document.getElementById("bs-boot-log");
    var closed = false;
    var timers = [];

    function done() {
      if (closed) return;
      closed = true;
      timers.forEach(clearTimeout);
      wrap.classList.add("is-done");
      setTimeout(function () { if (wrap.parentNode) wrap.parentNode.removeChild(wrap); }, 420);
      document.removeEventListener("keydown", done);
    }

    wrap.addEventListener("click", done);
    document.addEventListener("keydown", done);
    timers.push(setTimeout(function () { if (fill) fill.style.width = "38%"; if (log) log.textContent = "SYNCING ARSENAL & TELEMETRY..."; }, 90));
    timers.push(setTimeout(function () { if (fill) fill.style.width = "76%"; if (log) log.textContent = "DECRYPTING 2026 CTF MATRIX..."; }, 340));
    timers.push(setTimeout(function () { if (fill) fill.style.width = "100%"; if (log) log.textContent = "ACCESS GRANTED // CLEARANCE ALPHA"; }, 640));
    timers.push(setTimeout(done, 980));
  }

  /* Classified Dossier & Mission Debrief Modal */
  function ensureDossierModal() {
    var bg = document.getElementById("bs-v4-dossier-bg");
    if (bg) return bg;
    bg = document.createElement("div");
    bg.id = "bs-v4-dossier-bg";
    bg.innerHTML =
      '<div class="bs-v4-dos-box" role="dialog" aria-modal="true">' +
        '<div class="bs-dos-bar"><span id="bs-dos-hdr">CLASSIFIED DOSSIER</span><button type="button" class="bs-dos-close" id="bs-dos-x">CLOSE [ESC]</button></div>' +
        '<div class="bs-dos-body" id="bs-dos-body"></div>' +
      '</div>';
    document.body.appendChild(bg);
    function close() { bg.classList.remove("is-open"); SFX.click(); }
    bg.addEventListener("click", function (e) { if (e.target === bg) close(); });
    document.getElementById("bs-dos-x").addEventListener("click", close);
    return bg;
  }

  function escapeHtml(s) {
    return String(s || "").replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }

  function openOperatorDossier(card, num) {
    var bg = ensureDossierModal();
    var img = card.querySelector("img");
    var roleEl = card.querySelector(".bs-v4-op-role");
    var nameEl = card.querySelector(".bs-v4-op-name");
    var roleTxt = roleEl ? (roleEl.getAttribute("data-bs-orig") || roleEl.textContent.trim()) : "OPERATOR";
    var nameTxt = nameEl ? nameEl.textContent.trim() : "BLACKSTROKE OPERATOR";
    var descTxt = "";
    card.querySelectorAll("p, div, span").forEach(function (el) {
      if (el.children.length > 0 || el.closest(".bs-v4-strip, .bs-v4-footline, .bs-op-ring")) return;
      if (el === roleEl || el === nameEl || el.classList.contains("bs-v4-wm")) return;
      var t = (el.textContent || "").trim();
      if (t.length > descTxt.length && t.length < 180) descTxt = t;
    });
    var handleMatch = nameTxt.match(/\(([^)]+)\)/);
    var handle = handleMatch ? handleMatch[1] : "";

    document.getElementById("bs-dos-hdr").textContent = "OPERATOR DOSSIER // OP-" + num;
    document.getElementById("bs-dos-body").innerHTML =
      (img ? '<div class="bs-op-ring" style="width:128px;height:128px;"><span class="bs-op-ticks"></span><img src="' + escapeHtml(img.getAttribute("src")) + '" alt="' + escapeHtml(nameTxt) + '" style="width:116px;height:116px;" /><span class="bs-op-vig"></span></div>' : '') +
      '<div class="bs-dos-title">' + escapeHtml(nameTxt) + '</div>' +
      '<div class="bs-dos-sub">' + escapeHtml(roleTxt) + '</div>' +
      '<p class="bs-dos-desc">' + escapeHtml(descTxt || "Core squad operative & competitive CTF contributor.") + '</p>' +
      (handle ? '<div class="bs-dos-actions"><button type="button" class="bs-dos-btn" id="bs-dos-copy">COPY HANDLE: ' + escapeHtml(handle) + '</button></div>' : '') +
      '<div class="bs-dos-barcode" aria-hidden="true"></div>';

    var cp = document.getElementById("bs-dos-copy");
    if (cp && handle) {
      cp.addEventListener("click", function () {
        SFX.click();
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(handle).catch(function () {});
        }
        cp.textContent = "COPIED \u2713 " + handle;
      });
    }
    SFX.open();
    bg.classList.add("is-open");
  }

  function openCampaignDebrief(card, num) {
    var bg = ensureDossierModal();
    var squad = (card.getAttribute("data-bs-squad") || "BLACKSTROKE").toUpperCase();
    var rankPill = card.querySelector(".bs-rank-pill");
    var rankTxt = rankPill ? (rankPill.getAttribute("data-bs-orig") || rankPill.textContent.trim()) : "TEAM ENTRY";
    var litCount = parseInt(card.getAttribute("data-bs-lit") || "3", 10);
    var tierLbl = card.getAttribute("data-bs-tierlbl") || "OPS DEPLOYED";

    var lines = [];
    card.querySelectorAll("h3, h4, p, div, span").forEach(function (el) {
      if (el.children.length > 0 || el.closest(".bs-v4-heatbar, .bs-v4-glare")) return;
      if (el.classList.contains("bs-v4-wm") || el.classList.contains("bs-squad-tag") || el.classList.contains("bs-rank-pill")) return;
      var t = (el.textContent || "").trim();
      if (t && lines.indexOf(t) === -1) lines.push(t);
    });
    var titleTxt = lines[0] || "2026 CTF CAMPAIGN";
    var venueTxt = lines[1] || "Competitive Cybersecurity Event";

    var segs = "";
    for (var i = 0; i < 8; i++) segs += '<span class="bs-v4-heat-seg' + (i < litCount ? ' is-lit' : '') + '"></span>';

    document.getElementById("bs-dos-hdr").textContent = "MISSION DEBRIEF // OPS-" + num;
    document.getElementById("bs-dos-body").innerHTML =
      '<div class="bs-squad-tag" data-bs-squad="' + escapeHtml(squad.toLowerCase()) + '" style="display:inline-block;margin-bottom:8px;">' + escapeHtml(squad) + '</div>' +
      '<div class="bs-dos-title" style="margin-top:4px;">' + escapeHtml(titleTxt) + '</div>' +
      '<div class="bs-dos-sub">' + escapeHtml(rankTxt) + '</div>' +
      '<p class="bs-dos-desc">' + escapeHtml(venueTxt) + '</p>' +
      '<div style="display:inline-flex;align-items:center;gap:10px;margin-bottom:18px;"><div class="bs-v4-heat-segs">' + segs + '</div><span class="bs-v4-heat-lbl">' + escapeHtml(tierLbl) + '</span></div>' +
      '<div class="bs-dos-barcode" aria-hidden="true"></div>';

    SFX.open();
    bg.classList.add("is-open");
  }

  /* CTRL+K Command Palette (Context-Aware Across ALL Pages) */
  var cmdOpen = false;
  var cmdSel = 0;
  var cmdFiltered = [];

  function buildCommands() {
    var isIdx = document.body.classList.contains("bs-page-index");
    var isLearn = document.body.classList.contains("bs-page-learn");
    var list = [
      { cat: "NAV", label: "Home // Command Deck", run: function () { window.location.href = "index.html"; } },
      { cat: "NAV", label: "Core Roster // Operators", run: function () { window.location.href = isIdx ? "#roster" : "index.html#roster"; } },
      { cat: "NAV", label: "2026 CTF Campaigns // Matrix", run: function () { window.location.href = isIdx ? "#campaigns" : "index.html#campaigns"; } },
      { cat: "NAV", label: "Learning Hub // DSA & Linux", run: function () { window.location.href = "learn.html"; } },
      { cat: "NAV", label: "Compiler IDE // Code Analyzer", run: function () { window.location.href = "compiler.html"; } },
      { cat: "EXT", label: "GitHub // Team BlackStroke", run: function () { window.open("https://github.com/team-blackstroke", "_blank", "noopener"); } },
      { cat: "THEME", label: "Theme: Crimson (Neon Ruby)", run: function () { applyThemeName("crimson"); } },
      { cat: "THEME", label: "Theme: Blood Gold (Molten)", run: function () { applyThemeName("gold"); } },
      { cat: "THEME", label: "Theme: Obsidian (Stealth Titanium)", run: function () { applyThemeName("obsidian"); } },
      { cat: "THEME", label: "Theme: Ash Violet (Cosmic)", run: function () { applyThemeName("violet"); } },
      { cat: "SYS", label: sfxOn ? "Disable UI Synth SFX" : "Enable UI Synth SFX", run: function () {
        var b = document.getElementById("bs-dk-sfx");
        if (b) b.click();
      } },
      { cat: "SYS", label: stealthOn ? "FX Mode: Switch to OVERDRIVE" : "FX Mode: Switch to STEALTH (Calm)", run: function () {
        stealthOn = !stealthOn;
        safeSet("bs_v4_stealth", stealthOn ? "1" : "0");
        document.documentElement.classList.toggle("bs-stealth", stealthOn);
      } },
      { cat: "SYS", label: "Scroll to Top", run: function () { window.scrollTo({ top: 0, behavior: "smooth" }); } },
      { cat: "SYS", label: "Replay Black-Site Boot Sequence", run: function () { playBootSequence(true); } }
    ];
    if (isLearn) {
      list.unshift(
        { cat: "LEARN", label: "Open Flashcard Drill Mode", run: function () { var b = document.getElementById("bs-fx-cards-btn"); if (b) b.click(); } },
        { cat: "LEARN", label: "Open Keyboard Shortcuts (?)", run: function () { var b = document.getElementById("bs-fx-help-btn"); if (b) b.click(); } }
      );
    }
    return list;
  }

  function ensureCmdPalette() {
    var bg = document.getElementById("bs-v4-cmd-bg");
    if (bg) return bg;
    bg = document.createElement("div");
    bg.id = "bs-v4-cmd-bg";
    bg.innerHTML =
      '<div class="bs-v4-cmd-box" role="dialog" aria-modal="true">' +
        '<div class="bs-v4-cmd-head">' +
          '<span class="bs-v4-cmd-tag">BS // CMD</span>' +
          '<input id="bs-v4-cmd-input" type="text" placeholder="Type a command, page, or theme..." autocomplete="off" />' +
        '</div>' +
        '<div id="bs-v4-cmd-list"></div>' +
        '<div class="bs-v4-cmd-foot"><span>&#8593;&#8595; Navigate &middot; Enter Run</span><span>Esc Close</span></div>' +
      '</div>';
    document.body.appendChild(bg);

    bg.addEventListener("click", function (e) { if (e.target === bg) closeCommandPalette(); });
    var inp = document.getElementById("bs-v4-cmd-input");
    inp.addEventListener("input", function () { cmdSel = 0; renderCmdList(inp.value); });
    inp.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); cmdSel = (cmdSel + 1) % Math.max(1, cmdFiltered.length); updateCmdActive(); SFX.tick(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); cmdSel = (cmdSel - 1 + Math.max(1, cmdFiltered.length)) % Math.max(1, cmdFiltered.length); updateCmdActive(); SFX.tick(); }
      else if (e.key === "Enter" && cmdFiltered[cmdSel]) { e.preventDefault(); var item = cmdFiltered[cmdSel]; closeCommandPalette(); SFX.click(); item.run(); }
    });
    return bg;
  }

  function updateCmdActive() {
    var btns = document.querySelectorAll("#bs-v4-cmd-list .bs-v4-cmd-item");
    btns.forEach(function (b, i) {
      b.classList.toggle("is-sel", i === cmdSel);
      if (i === cmdSel && b.scrollIntoView) b.scrollIntoView({ block: "nearest" });
    });
  }

  function renderCmdList(q) {
    var box = document.getElementById("bs-v4-cmd-list");
    if (!box) return;
    var query = (q || "").trim().toLowerCase();
    var all = buildCommands();
    cmdFiltered = all.filter(function (c) {
      return !query || c.label.toLowerCase().indexOf(query) !== -1 || c.cat.toLowerCase().indexOf(query) !== -1;
    });
    box.innerHTML = "";
    if (!cmdFiltered.length) {
      box.innerHTML = '<div style="padding:18px;text-align:center;font-family:var(--bs-font-mono);font-size:0.75rem;color:var(--bs-muted);">NO MATCHING COMMAND</div>';
      return;
    }
    cmdFiltered.forEach(function (c, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "bs-v4-cmd-item" + (i === cmdSel ? " is-sel" : "");
      b.innerHTML = '<span>' + escapeHtml(c.label) + '</span><span class="bs-v4-cmd-cat">' + escapeHtml(c.cat) + '</span>';
      b.addEventListener("mouseenter", function () { cmdSel = i; updateCmdActive(); });
      b.addEventListener("click", function () { closeCommandPalette(); SFX.click(); c.run(); });
      box.appendChild(b);
    });
  }

  function openCommandPalette() {
    var bg = ensureCmdPalette();
    cmdOpen = true;
    cmdSel = 0;
    var inp = document.getElementById("bs-v4-cmd-input");
    inp.value = "";
    renderCmdList("");
    bg.classList.add("is-open");
    SFX.open();
    setTimeout(function () { inp.focus(); }, 20);
  }

  function closeCommandPalette() {
    var bg = document.getElementById("bs-v4-cmd-bg");
    if (bg) bg.classList.remove("is-open");
    cmdOpen = false;
  }

  function bindGlobalKeys() {
    document.addEventListener("keydown", function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (cmdOpen) closeCommandPalette();
        else openCommandPalette();
        return;
      }
      if (e.key === "Escape") {
        if (cmdOpen) { closeCommandPalette(); return; }
        var dos = document.getElementById("bs-v4-dossier-bg");
        if (dos && dos.classList.contains("is-open")) { dos.classList.remove("is-open"); SFX.click(); }
      }
    });
  }

  /* Subtle Text-Decode Scramble on Hover */
  function bindScramble(el) {
    if (!el || el.getAttribute("data-bs-scram-ready") === "1" || reduceMotion || isCoarse) return;
    var orig = (el.textContent || "").trim();
    if (!orig || orig.length > 44) return;
    el.setAttribute("data-bs-scram-ready", "1");
    el.setAttribute("data-bs-orig", orig);
    var timer = null;
    var host = el.closest(".bs-v4-roster, .bs-v4-ctf") || el;
    host.addEventListener("mouseenter", function () {
      if (timer) clearInterval(timer);
      var step = 0;
      timer = setInterval(function () {
        var out = "";
        for (var i = 0; i < orig.length; i++) {
          var ch = orig[i];
          if (ch === " " || ch === "\u00b7" || ch === "&" || i < step) out += ch;
          else out += GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        }
        el.textContent = out;
        step += 1.9;
        if (step >= orig.length + 1) { clearInterval(timer); timer = null; el.textContent = orig; }
      }, 22);
    });
    host.addEventListener("mouseleave", function () {
      if (timer) { clearInterval(timer); timer = null; }
      el.textContent = orig;
    });
  }

  function animateCount(el) {
    if (reduceMotion) return;
    var raw = (el.textContent || "").trim();
    if (!/^\d{1,4}$/.test(raw)) return;
    var target = parseInt(raw, 10);
    var start = performance.now();
    var dur = 760;
    el.textContent = "0";
    function frame(t) {
      var p = Math.min(1, (t - start) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(target * eased));
      if (p < 1) requestAnimationFrame(frame);
      else el.textContent = raw;
    }
    requestAnimationFrame(frame);
  }

  function addWmAndGlare(card, numStr) {
    if (!card.querySelector(".bs-v4-wm")) {
      var wm = document.createElement("span");
      wm.className = "bs-v4-wm";
      wm.setAttribute("aria-hidden", "true");
      wm.textContent = numStr;
      card.appendChild(wm);
    }
    if (!card.querySelector(".bs-v4-glare")) {
      var gl = document.createElement("span");
      gl.className = "bs-v4-glare";
      gl.setAttribute("aria-hidden", "true");
      card.appendChild(gl);
    }
  }

  function findExactLabel(re) {
    var all = document.querySelectorAll("h1, h2, h3, h4, p, div, span");
    var best = null;
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      if (el.closest("#siteHeader")) continue;
      var t = (el.textContent || "").trim();
      if (!t || t.length > 64 || !re.test(t)) continue;
      if (!best || el.children.length < best.children.length || (el.children.length === best.children.length && t.length < (best.textContent || "").trim().length)) {
        best = el;
      }
    }
    return best;
  }

  function findCardGridByHint(hintRe, minSiblings, requireImg) {
    var anchor = findExactLabel(hintRe);
    if (!anchor) return null;
    var node = anchor;
    for (var depth = 0; depth < 8 && node && node !== document.body; depth++) {
      var p = node.parentElement;
      if (!p || p === document.body) break;
      var kids = Array.from(p.children).filter(function (c) {
        return c.tagName !== "STYLE" && c.tagName !== "SCRIPT" && c.id !== "bs-ctf-filters";
      });
      if (kids.length >= minSiblings && kids.length <= 16) {
        var cs = getComputedStyle(p);
        if (cs.display.indexOf("grid") !== -1 || cs.display.indexOf("flex") !== -1) {
          if (requireImg) {
            if (kids.filter(function (k) { return !!k.querySelector("img"); }).length >= minSiblings) return p;
          } else {
            return p;
          }
        }
      }
      node = p;
    }
    return null;
  }

  function wrapAvatarInOrbitalRing(card) {
    var img = card.querySelector("img");
    if (!img || img.closest(".bs-op-ring")) return;
    var parent = img.parentElement;
    var ring = null;
    if (parent && parent !== card && parent.children.length === 1) {
      ring = parent;
      ring.classList.add("bs-op-ring");
    } else {
      ring = document.createElement("span");
      ring.className = "bs-op-ring";
      img.parentNode.insertBefore(ring, img);
      ring.appendChild(img);
    }
    if (!ring.querySelector(".bs-op-ticks")) {
      var tk = document.createElement("span");
      tk.className = "bs-op-ticks";
      tk.setAttribute("aria-hidden", "true");
      ring.appendChild(tk);
    }
    if (!ring.querySelector(".bs-op-vig")) {
      var vg = document.createElement("span");
      vg.className = "bs-op-vig";
      vg.setAttribute("aria-hidden", "true");
      ring.appendChild(vg);
    }
  }

  function upgradeIndexPage() {
    if (!document.body.classList.contains("bs-page-index")) return;

    var h1 = document.querySelector("h1");
    if (h1) {
      h1.classList.add("bs-hero-title");
      var heroScope = h1.closest("section") || h1.parentElement;
      if (heroScope) {
        heroScope.querySelectorAll("a, button").forEach(function (el) {
          if (el.closest("#siteHeader")) return;
          var r = el.getBoundingClientRect();
          if (r.width >= 70 && r.height >= 26) el.classList.add("bs-hero-btn");
        });
      }
    }

    // 1. Section headers
    [
      { re: /^\|?\s*CORE ROSTER$/i, num: "01", meta: "SQUAD // CLEARANCE ALPHA" },
      { re: /^\|?\s*2026 TEAM CTF CAMPAIGNS$/i, num: "02", meta: "BATTLE LOG // OPS 2026" }
    ].forEach(function (def) {
      var el = findExactLabel(def.re);
      if (!el) return;
      if (el.childNodes.length && el.childNodes[0].nodeType === 3) {
        el.childNodes[0].nodeValue = el.childNodes[0].nodeValue.replace(/^\s*\|\s*/, "");
      }
      el.classList.add("bs-v4-sec-head");
      el.setAttribute("data-bs-sec-num", def.num);
      el.setAttribute("data-bs-sec-meta", def.meta);
    });

    // 2. Telemetry stat modules
    var statTags = ["[NET.OPS]", "[CTF.2026]", "[LANG.IDE]", "[SYS.STATE]"];
    var statGrid = findCardGridByHint(/CORE OPERATORS/i, 3, false);
    if (statGrid) {
      Array.from(statGrid.children).forEach(function (box, idx) {
        if (box.classList.contains("bs-v4-stat")) return;
        box.classList.add("bs-v4-stat", "bs-reveal");
        box.setAttribute("data-bs-spot", "1");
        box.setAttribute("data-bs-tag", statTags[idx % statTags.length]);
        box.style.transitionDelay = (idx * 55) + "ms";
        var leafs = Array.from(box.querySelectorAll("div, span, p, strong, b, h2, h3")).filter(function (x) {
          return x.children.length === 0 && (x.textContent || "").trim().length > 0;
        });
        if (leafs.length >= 1) { leafs[0].classList.add("bs-v4-stat-val"); animateCount(leafs[0]); }
        if (leafs.length >= 2) leafs[1].classList.add("bs-v4-stat-lbl");
        var led = document.createElement("span");
        led.className = "bs-v4-led";
        led.setAttribute("aria-hidden", "true");
        box.appendChild(led);
      });
    }

    // 3. Classified Operator Roster Cards + Dossier Modal Click
    var rosterGrid = findCardGridByHint(/FOUNDER\s*&\s*TEAM LEAD|Muhammad Subhan|Poorab Kumar/i, 3, true);
    if (rosterGrid) {
      Array.from(rosterGrid.children).forEach(function (card, idx) {
        if (card.classList.contains("bs-v4-roster")) return;
        var num = String(idx + 1).padStart(2, "0");
        card.classList.add("bs-v4-roster", "bs-reveal");
        card.setAttribute("data-bs-spot", "1");
        card.setAttribute("data-bs-tilt", "1");
        card.setAttribute("title", "Click to open Operator Dossier");
        card.style.transitionDelay = Math.min(idx * 70, 300) + "ms";

        if (!card.querySelector(".bs-v4-strip")) {
          var strip = document.createElement("div");
          strip.className = "bs-v4-strip";
          strip.setAttribute("aria-hidden", "true");
          strip.innerHTML = '<span>OP // ' + num + '</span><span class="bs-v4-strip-dot">ACTIVE</span>';
          card.appendChild(strip);
        }
        if (!card.querySelector(".bs-v4-footline")) {
          var fl = document.createElement("div");
          fl.className = "bs-v4-footline";
          fl.setAttribute("aria-hidden", "true");
          fl.innerHTML = '<span>KHI-PK // BLK-STRK</span><span class="bs-v4-barcode"></span>';
          card.appendChild(fl);
        }

        wrapAvatarInOrbitalRing(card);
        addWmAndGlare(card, num);

        card.querySelectorAll("div, span, p, h3, h4").forEach(function (el) {
          if (el.children.length > 0 || el.closest(".bs-v4-strip, .bs-v4-footline, .bs-op-ring")) return;
          var t = (el.textContent || "").trim();
          if (/^#\d+\s*[\u00b7\-|]/i.test(t) || /FOUNDER|CO-LEAD|CORE CTF|CTF MEMBER/i.test(t)) {
            el.classList.add("bs-v4-op-role");
            bindScramble(el);
          } else if (/Ali Mohammad|Muhammad Subhan|Abdullah Masood|Poorab Kumar/i.test(t)) {
            el.classList.add("bs-v4-op-name");
          }
        });

        card.addEventListener("mouseenter", function () { SFX.tick(); });
        card.addEventListener("click", function (e) {
          if (e.target.closest("a, button")) return;
          openOperatorDossier(card, num);
        });
      });
    }

    // 4. 2026 CTF Campaign Matrix + Rank Heat Bars + Debrief Click + 8th Telemetry Tile
    var campGrid = findCardGridByHint(/SuperComp 2026|E33-Cyberstrix|Teknofest 4\.0/i, 4, false);
    if (campGrid) {
      var realCards = Array.from(campGrid.children).filter(function (el) {
        return el.getAttribute("data-bs-generated") !== "1";
      });
      var counts = { all: realCards.length, blackstroke: 0, cyphrion: 0, top30: 0, top5: 0 };

      realCards.forEach(function (card, idx) {
        var num = String(idx + 1).padStart(2, "0");
        var txt = (card.textContent || "").trim();
        var squad = /cyphrion/i.test(txt) ? "cyphrion" : (/blackstroke/i.test(txt) ? "blackstroke" : "other");
        if (squad === "blackstroke") counts.blackstroke++;
        if (squad === "cyphrion") counts.cyphrion++;

        var rm = txt.match(/(\d+)(?:st|nd|rd|th)\s+Place/i);
        var rk = rm ? parseInt(rm[1], 10) : 999;
        var tier = rk <= 5 ? "elite" : (rk <= 30 ? "high" : "ops");
        var rankTier = rk <= 5 ? "podium" : (rk <= 30 ? "top" : "ops");
        var lit = rk <= 5 ? 8 : (rk <= 30 ? 6 : (rk <= 200 ? 4 : 3));
        var tierLbl = rk <= 5 ? "TIER // PODIUM" : (rk <= 30 ? "TIER // TOP 30" : "TIER // DEPLOYED");
        if (rk <= 5) counts.top5++;
        if (rk <= 30) counts.top30++;

        card.classList.add("bs-v4-ctf", "bs-reveal");
        card.setAttribute("data-bs-spot", "1");
        card.setAttribute("data-bs-tilt", "1");
        card.setAttribute("data-bs-squad", squad);
        card.setAttribute("data-bs-tier", tier);
        card.setAttribute("data-bs-rank", String(rk));
        card.setAttribute("data-bs-lit", String(lit));
        card.setAttribute("data-bs-tierlbl", tierLbl);
        card.setAttribute("title", "Click to open Mission Debrief");
        card.style.transitionDelay = Math.min(idx * 55, 340) + "ms";

        card.querySelectorAll("span, div, p, b, strong").forEach(function (el) {
          if (el.children.length > 0) return;
          var t = (el.textContent || "").trim();
          if (/^(BLACKSTROKE|CYPHRION)$/i.test(t)) {
            el.classList.add("bs-squad-tag");
            el.setAttribute("data-bs-squad", t.toLowerCase());
          } else if (/^(\d+(?:st|nd|rd|th)\s+Place|Competing Squad|Team Entry|Winner|Finalist)$/i.test(t)) {
            el.classList.add("bs-rank-pill");
            el.setAttribute("data-bs-rank-tier", rankTier);
            bindScramble(el);
          }
        });

        if (!card.querySelector(".bs-v4-heatbar")) {
          var hb = document.createElement("div");
          hb.className = "bs-v4-heatbar";
          hb.setAttribute("aria-hidden", "true");
          var segs = "";
          for (var s = 0; s < 8; s++) segs += '<span class="bs-v4-heat-seg' + (s < lit ? ' is-lit' : '') + '"></span>';
          hb.innerHTML = '<div class="bs-v4-heat-segs">' + segs + '</div><span class="bs-v4-heat-lbl">' + tierLbl + '</span>';
          card.appendChild(hb);
        }

        addWmAndGlare(card, num);
        card.addEventListener("mouseenter", function () { SFX.tick(); });
        card.addEventListener("click", function (e) {
          if (e.target.closest("a, button")) return;
          openCampaignDebrief(card, num);
        });
      });

      var sumCard = campGrid.querySelector('[data-bs-generated="1"]');
      var colCount = getComputedStyle(campGrid).gridTemplateColumns.trim().split(/\s+/).filter(Boolean).length;
      if (!sumCard && colCount === 4 && realCards.length % 4 === 3) {
        sumCard = document.createElement("div");
        sumCard.className = "bs-v4-ctf bs-ctf-summary bs-reveal";
        sumCard.setAttribute("data-bs-generated", "1");
        sumCard.setAttribute("data-bs-spot", "1");
        sumCard.setAttribute("data-bs-tilt", "1");
        sumCard.innerHTML =
          '<div>' +
            '<div class="bs-sum-eyebrow"><span class="bs-sum-dot"></span>2026 TELEMETRY</div>' +
            '<div class="bs-sum-title">Ops Archive &amp; Arsenal</div>' +
            '<p class="bs-sum-stats">' + counts.all + ' Campaigns &middot; ' + counts.top5 + ' Top-5 &middot; ' + counts.top30 + ' Top-30</p>' +
          '</div>' +
          '<div class="bs-sum-actions">' +
            '<a class="bs-sum-btn" href="https://github.com/team-blackstroke" target="_blank" rel="noopener">GitHub &#8599;</a>' +
            '<a class="bs-sum-btn" href="learn.html">Learn &rarr;</a>' +
            '<a class="bs-sum-btn" href="compiler.html">Compiler &rarr;</a>' +
          '</div>';
        addWmAndGlare(sumCard, String(realCards.length + 1).padStart(2, "0"));
        campGrid.appendChild(sumCard);
      }

      if (!document.getElementById("bs-ctf-filters") && campGrid.parentNode) {
        var fBar = document.createElement("div");
        fBar.id = "bs-ctf-filters";
        [
          { key: "all", label: "ALL // " + counts.all },
          { key: "blackstroke", label: "BLACKSTROKE // " + counts.blackstroke },
          { key: "cyphrion", label: "CYPHRION // " + counts.cyphrion },
          { key: "top30", label: "TOP 30 // " + counts.top30 }
        ].forEach(function (d, i) {
          var b = document.createElement("button");
          b.type = "button";
          b.className = "bs-flt-pill" + (i === 0 ? " is-active" : "");
          b.textContent = d.label;
          b.addEventListener("click", function () {
            SFX.click();
            fBar.querySelectorAll(".bs-flt-pill").forEach(function (x) { x.classList.remove("is-active"); });
            b.classList.add("is-active");
            realCards.forEach(function (c) {
              var sq = c.getAttribute("data-bs-squad");
              var rk = parseInt(c.getAttribute("data-bs-rank") || "999", 10);
              var show = d.key === "all" || (d.key === "blackstroke" && sq === "blackstroke") || (d.key === "cyphrion" && sq === "cyphrion") || (d.key === "top30" && rk <= 30);
              c.classList.toggle("bs-card-hidden", !show);
              if (show) c.classList.add("is-in");
            });
            if (sumCard) {
              sumCard.classList.toggle("bs-card-hidden", d.key !== "all");
              if (d.key === "all") sumCard.classList.add("is-in");
            }
          });
          fBar.appendChild(b);
        });
        campGrid.parentNode.insertBefore(fBar, campGrid);
      }
    }

    // 5. Tactical Footer
    var footer = document.querySelector("footer");
    if (footer && !footer.classList.contains("bs-cmd-footer")) {
      footer.classList.add("bs-cmd-footer");
      if (!footer.querySelector(".bs-footer-status")) {
        var st = document.createElement("span");
        st.className = "bs-footer-status";
        st.title = "Click to replay boot sequence";
        st.textContent = "SYS // v4.0 ONLINE";
        st.addEventListener("click", function () { playBootSequence(true); });
        (footer.querySelector("p, div") || footer).appendChild(st);
      }
    }

    // Reveal with guaranteed fallback
    var reveals = Array.from(document.querySelectorAll(".bs-reveal"));
    if (reduceMotion || !("IntersectionObserver" in window)) {
      reveals.forEach(function (el) { el.classList.add("is-in"); });
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
        });
      }, { threshold: 0.06 });
      reveals.forEach(function (el) {
        if (el.getBoundingClientRect().top < window.innerHeight * 0.96) el.classList.add("is-in");
        else io.observe(el);
      });
      setTimeout(function () { reveals.forEach(function (el) { el.classList.add("is-in"); }); }, 800);
    }
  }

  function bindScrollSpy() {
    if (!document.body.classList.contains("bs-page-index")) return;
    var navLinks = Array.from(document.querySelectorAll("#siteHeader .nav-pills a"));
    if (!navLinks.length) return;
    var homeLink = navLinks.find(function (a) { return /index\.html$|^#$|^\/$/i.test(a.getAttribute("href") || ""); });
    var rosterLink = navLinks.find(function (a) { return (a.getAttribute("href") || "").indexOf("#roster") !== -1; });
    var ctfLink = navLinks.find(function (a) { return (a.getAttribute("href") || "").indexOf("#campaigns") !== -1; });
    var rosterSec = document.getElementById("roster");
    var campSec = document.getElementById("campaigns");

    function updateActive() {
      var y = window.scrollY || 0;
      var atBottom = (window.innerHeight + y) >= (document.documentElement.scrollHeight - 40);
      var target = homeLink;
      if (atBottom && campSec && ctfLink) target = ctfLink;
      else if (campSec && ctfLink && campSec.getBoundingClientRect().top <= 240) target = ctfLink;
      else if (rosterSec && rosterLink && rosterSec.getBoundingClientRect().top <= 240) target = rosterLink;
      if (target) navLinks.forEach(function (a) { a.classList.toggle("active", a === target); });
    }
    window.addEventListener("scroll", updateActive, { passive: true });
    window.addEventListener("hashchange", function () { setTimeout(updateActive, 80); });
    updateActive();
  }

  function bindSpotlightAndTilt() {
    var raf = null;
    var lastE = null;
    var activeCard = null;
    document.addEventListener("pointermove", function (e) {
      lastE = e;
      if (raf) return;
      raf = requestAnimationFrame(function () {
        raf = null;
        var ev = lastE;
        if (!ev || !ev.target || !ev.target.closest) return;
        var card = ev.target.closest("[data-bs-spot='1']");
        if (activeCard && activeCard !== card) {
          activeCard.style.setProperty("--rx", "0deg");
          activeCard.style.setProperty("--ry", "0deg");
          activeCard = null;
        }
        if (!card) return;
        var r = card.getBoundingClientRect();
        var px = (ev.clientX - r.left) / Math.max(1, r.width);
        var py = (ev.clientY - r.top) / Math.max(1, r.height);
        card.style.setProperty("--mx", (ev.clientX - r.left).toFixed(1) + "px");
        card.style.setProperty("--my", (ev.clientY - r.top).toFixed(1) + "px");
        card.style.setProperty("--mxp", (px * 100).toFixed(1) + "%");
        if (!isCoarse && !reduceMotion && card.getAttribute("data-bs-tilt") === "1") {
          activeCard = card;
          card.style.setProperty("--rx", ((0.5 - py) * 6.0).toFixed(2) + "deg");
          card.style.setProperty("--ry", ((px - 0.5) * 6.8).toFixed(2) + "deg");
        }
      });
    }, { passive: true });
  }

  function bindScrollState() {
    function upd() { document.body.classList.toggle("bs-scrolled", (window.scrollY || 0) > 16); }
    window.addEventListener("scroll", upd, { passive: true });
    upd();
  }

  function tagOtherTargets() {
    document.querySelectorAll(".card, .bs-fx-card, #bs-fx-toolbar, #bs-fx-sidebar-box").forEach(function (el) {
      if (el.id === "bs-linux-paper" || el.classList.contains("bs-fx-paper-flow")) return;
      el.setAttribute("data-bs-spot", "1");
    });
  }

  function snapInitialHash() {
    var h = window.location.hash;
    if (!h || h.length < 2 || !document.body.classList.contains("bs-page-index")) return;
    var t = null;
    try { t = document.querySelector(h); } catch (e) {}
    if (t) setTimeout(function () { t.scrollIntoView({ behavior: "auto", block: "start" }); }, 70);
  }

  function boot() {
    loadFonts();
    tagPage();
    mountAtmosphere();
    syncNavSpacer();
    bindThemeShockwave();
    mountHudDock();
    mountCursorReticle();
    bindGlobalKeys();
    tagOtherTargets();
    upgradeIndexPage();
    bindScrollSpy();
    bindSpotlightAndTilt();
    bindScrollState();
    snapInitialHash();
    playBootSequence(false);

    window.addEventListener("resize", syncNavSpacer, { passive: true });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(syncNavSpacer).catch(function () {});
    }
    var hdr = document.getElementById("siteHeader");
    if (hdr && "ResizeObserver" in window) {
      new ResizeObserver(syncNavSpacer).observe(hdr);
    }
    setTimeout(function () { syncNavSpacer(); tagOtherTargets(); }, 400);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();