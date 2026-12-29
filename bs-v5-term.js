/* ==========================================================================
   BLACK STROKE v5 — PHASE 2: INTERACTIVE DROP-DOWN HACKER TERMINAL
   ========================================================================== */
(function () {
  "use strict";

  var BOOT_TS = Date.now();
  var HIST_KEY = "bs_v5_term_hist";
  var FLAG_KEY = "bs_v5_term_flag";
  var ROSTER_CACHE = "bs_v5_cache_roster";
  var CTF_CACHE = "bs_v5_cache_ctfs";
  var SECRET_FLAG = "BS{SH3LL_M4ST3R_v5}";

  var isOpen = false;
  var history = [];
  var histIdx = 0;
  var draftLine = "";
  var rootUnlocked = false;
  var customCmds = {};
  var matrixOn = false;
  var matrixGreen = false;
  var matrixRaf = null;
  var matrixDrops = [];

  function safeGet(k, d) { try { var v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } }
  function safeSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function safeJsonGet(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }

  function bus() { return window.BS5 || null; }
  function playSfx(name) {
    var b = bus();
    if (b && b.sfx && typeof b.sfx[name] === "function") b.sfx[name]();
  }
  function fireToast(title, msg, kind, ms) {
    var b = bus();
    if (b && typeof b.toast === "function") b.toast(title, msg, kind, ms);
  }
  function fireEmp() {
    var b = bus();
    if (b && typeof b.emp === "function") b.emp();
  }

  function escHtml(s) {
    return String(s || "").replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }

  /* ---------- Crypto & Encoding Helpers ---------- */
  function rot13(s) {
    return String(s || "").replace(/[A-Za-z]/g, function (ch) {
      var c = ch.charCodeAt(0);
      var base = c >= 97 ? 97 : 65;
      return String.fromCharCode(((c - base + 13) % 26) + base);
    });
  }
  function utf8ToB64(str) {
    var bytes = new TextEncoder().encode(str);
    var bin = "";
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }
  function b64ToUtf8(b64) {
    var clean = b64.replace(/\s+/g, "");
    var bin = atob(clean);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }
  function strToHex(str) {
    var bytes = new TextEncoder().encode(str);
    var out = [];
    for (var i = 0; i < bytes.length; i++) out.push(bytes[i].toString(16).padStart(2, "0"));
    return out.join(" ");
  }
  function hexToStr(hex) {
    var clean = hex.replace(/0x/gi, "").replace(/[^0-9a-f]/gi, "");
    if (!clean || clean.length % 2 !== 0) throw new Error("Hex length must be even");
    var bytes = new Uint8Array(clean.length / 2);
    for (var i = 0; i < clean.length; i += 2) bytes[i / 2] = parseInt(clean.slice(i, i + 2), 16);
    return new TextDecoder().decode(bytes);
  }

  /* ---------- Live DOM Scraper + Cross-Page Cache ---------- */
  function scrapeRoster() {
    var cards = document.querySelectorAll(".bs-v4-roster");
    if (!cards.length) return safeJsonGet(ROSTER_CACHE, []);
    var out = [];
    cards.forEach(function (c, i) {
      var nm = c.querySelector(".bs-v4-op-name");
      var rl = c.querySelector(".bs-v4-op-role");
      var nameTxt = nm ? nm.textContent.trim() : "Operator " + (i + 1);
      var roleTxt = rl ? (rl.getAttribute("data-bs-orig") || rl.textContent.trim()) : "SQUAD MEMBER";
      out.push({ id: "OP-" + String(i + 1).padStart(2, "0"), name: nameTxt, role: roleTxt });
    });
    if (out.length) safeSet(ROSTER_CACHE, JSON.stringify(out));
    return out;
  }

  function scrapeCtfs() {
    var cards = Array.from(document.querySelectorAll(".bs-v4-ctf")).filter(function (c) {
      return c.getAttribute("data-bs-generated") !== "1";
    });
    if (!cards.length) return safeJsonGet(CTF_CACHE, []);
    var out = [];
    cards.forEach(function (c, i) {
      var squad = (c.getAttribute("data-bs-squad") || "blackstroke").toUpperCase();
      var rank = parseInt(c.getAttribute("data-bs-rank") || "999", 10);
      var rp = c.querySelector(".bs-rank-pill");
      var rankTxt = rp ? (rp.getAttribute("data-bs-orig") || rp.textContent.trim()) : "ENTRY";
      var lines = [];
      c.querySelectorAll("h3, h4, p, div, span").forEach(function (el) {
        if (el.children.length > 0 || el.closest(".bs-v4-heatbar, .bs-v4-glare")) return;
        if (el.classList.contains("bs-v4-wm") || el.classList.contains("bs-squad-tag") || el.classList.contains("bs-rank-pill")) return;
        var t = (el.textContent || "").trim();
        if (t && lines.indexOf(t) === -1) lines.push(t);
      });
      out.push({
        id: "OPS-" + String(i + 1).padStart(2, "0"),
        title: lines[0] || "CTF Event " + (i + 1),
        venue: lines[1] || "",
        squad: squad,
        rank: rank,
        rankText: rankTxt
      });
    });
    if (out.length) safeSet(CTF_CACHE, JSON.stringify(out));
    return out;
  }

  /* ---------- Matrix Rain Canvas Engine ---------- */
  function setMatrix(on, useGreen) {
    if (document.documentElement.classList.contains("bs-stealth")) {
      return "Disable STEALTH mode first ('stealth off').";
    }
    var canvas = document.getElementById("bs-v5-matrix");
    if (!canvas) {
      canvas = document.createElement("canvas");
      canvas.id = "bs-v5-matrix";
      canvas.setAttribute("aria-hidden", "true");
      document.body.appendChild(canvas);
    }
    if (!on) {
      matrixOn = false;
      canvas.classList.remove("is-on");
      if (matrixRaf) { cancelAnimationFrame(matrixRaf); matrixRaf = null; }
      if (bus() && bus().setCanvasPaused) bus().setCanvasPaused(false);
      return "Matrix rain: OFF (constellation restored).";
    }
    if (typeof useGreen === "boolean") matrixGreen = useGreen;
    matrixOn = true;
    canvas.classList.add("is-on");
    if (bus() && bus().setCanvasPaused) bus().setCanvasPaused(true);

    var ctx = canvas.getContext("2d");
    var fontSize = 15;
    var glyphs = "0123456789ABCDEFBLKSTRK#/$@*";
    var lastDraw = 0;

    function size() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      var cols = Math.floor(canvas.width / fontSize);
      matrixDrops = [];
      for (var i = 0; i < cols; i++) matrixDrops[i] = Math.floor(Math.random() * -40);
    }
    if (!canvas.getAttribute("data-bs-bound")) {
      canvas.setAttribute("data-bs-bound", "1");
      window.addEventListener("resize", function () { if (matrixOn) size(); }, { passive: true });
    }
    size();
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    function draw(ts) {
      if (!matrixOn) return;
      matrixRaf = requestAnimationFrame(draw);
      if (document.hidden || ts - lastDraw < 42) return;
      lastDraw = ts;

      ctx.fillStyle = "rgba(4, 2, 7, 0.14)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.font = "700 " + fontSize + "px 'JetBrains Mono', monospace";

      var colStr = "#4ade80";
      if (!matrixGreen && bus() && bus().getThemeColors) {
        var c = bus().getThemeColors().c2;
        colStr = "rgb(" + c[0] + "," + c[1] + "," + c[2] + ")";
      }

      for (var i = 0; i < matrixDrops.length; i++) {
        var ch = glyphs[Math.floor(Math.random() * glyphs.length)];
        var x = i * fontSize;
        var y = matrixDrops[i] * fontSize;
        ctx.fillStyle = Math.random() > 0.92 ? "#ffffff" : colStr;
        ctx.fillText(ch, x, y);
        if (y > canvas.height && Math.random() > 0.975) matrixDrops[i] = 0;
        matrixDrops[i]++;
      }
    }
    if (matrixRaf) cancelAnimationFrame(matrixRaf);
    matrixRaf = requestAnimationFrame(draw);
    return "Matrix rain: ONLINE (" + (matrixGreen ? "classic green" : "theme-synced") + "). Run 'matrix off' to stop.";
  }

  /* ---------- Safe Chromatic Glitch Trigger ---------- */
  function triggerGlitch() {
    var root = document.documentElement;
    root.classList.remove("bs-v5-glitch");
    void root.offsetWidth;
    root.classList.add("bs-v5-glitch");
    fireEmp();
    setTimeout(function () { root.classList.remove("bs-v5-glitch"); }, 900);
  }

  /* ---------- Theme Helper ---------- */
  function switchTheme(arg) {
    var order = ["crimson", "gold", "obsidian", "violet"];
    var cur = (document.documentElement.getAttribute("data-theme") || "crimson").toLowerCase();
    var target = (arg || "").toLowerCase();
    if (!target || target === "list") return "Themes: crimson | gold | obsidian | violet | next (current: " + cur + ")";
    if (target === "next") target = order[(order.indexOf(cur) + 1) % order.length];
    if (order.indexOf(target) === -1) return "Unknown theme '" + target + "'. Use: crimson | gold | obsidian | violet | next";
    var sel = document.querySelector("#siteHeader .theme-sel");
    if (sel) {
      var opts = Array.from(sel.options);
      var m = opts.find(function (o) {
        return o.value.toLowerCase() === target || o.text.toLowerCase().indexOf(target) !== -1;
      });
      if (m) {
        sel.value = m.value;
        sel.dispatchEvent(new Event("change", { bubbles: true }));
        return "Theme shifted -> " + target.toUpperCase();
      }
    }
    document.documentElement.setAttribute("data-theme", target);
    return "Theme shifted -> " + target.toUpperCase();
  }

  /* ---------- Terminal DOM Output Helpers ---------- */
  function getOut() { return document.getElementById("bs-v5-term-out"); }
  function scrollOut() {
    var o = getOut();
    if (o) o.scrollTop = o.scrollHeight;
  }
  function printLine(text, cls, isHtml) {
    var o = getOut();
    if (!o) return;
    var d = document.createElement("div");
    d.className = "bs-tm-line" + (cls ? " " + cls : "");
    if (isHtml) d.innerHTML = text;
    else d.textContent = text;
    o.appendChild(d);
    while (o.children.length > 260) o.removeChild(o.firstChild);
    scrollOut();
  }
  function promptLabel() {
    return rootUnlocked ? "root@blackstroke:~#" : "op@blackstroke:~$";
  }
  function syncPromptUI() {
    var p = document.getElementById("bs-v5-term-prompt");
    if (!p) return;
    p.textContent = promptLabel();
    p.classList.toggle("is-root", rootUnlocked);
  }
  function pageName() {
    return (window.location.pathname.split("/").pop() || "index.html").toLowerCase();
  }
  function pktNow() {
    try { return new Date().toLocaleString("en-GB", { timeZone: "Asia/Karachi", hour12: false }) + " PKT"; }
    catch (e) { return new Date().toLocaleString(); }
  }
  function formatUptime() {
    var sec = Math.floor((Date.now() - BOOT_TS) / 1000);
    var m = Math.floor(sec / 60);
    var s = sec % 60;
    return m + "m " + String(s).padStart(2, "0") + "s";
  }

  /* ---------- Virtual Filesystem ---------- */
  var SECRET_CIPHER = rot13(utf8ToB64(SECRET_FLAG));
  function getVfs() {
    return {
      "index.html":    "Command Deck (Hero, Core Roster, 2026 CTF Campaigns). Run: goto home",
      "learn.html":    "Tactical Training Console (Linux, DSA, Flashcards). Run: goto learn",
      "compiler.html": "Cyber IDE & Analyzer Workbench. Run: goto compiler",
      "roster.db":     "Dynamic squad index. Run 'roster' to inspect operators.",
      "ctfs_2026.json":"2026 competitive battle log. Run 'ctfs' to query events.",
      "links.txt":     "Run 'links' to open Team BlackStroke & deck endpoints.",
      "manifest.sys":  "BLACK STROKE v5.2 // Phase 1 (FX Bus) + Phase 2 (Terminal Shell)",
      "blackstroke.key": "[CLASSIFIED PAYLOAD]\n" + SECRET_CIPHER + "\n\nHINT: Double-wrapped (ROT13 -> BASE64). Crack it here and run: submit <flag>"
    };
  }

  /* ---------- Built-In Command Registry ---------- */
  var BUILTINS = {
    help: {
      desc: "Show available commands",
      run: function () {
        printLine("=== BLACK STROKE // COMMAND DIRECTORY ===", "t-hi");
        printLine("  CORE     : help  whoami  neofetch  clear  ls  cat <file>  date  uptime  exit", "t-muted");
        printLine("  SQUAD    : roster  ctfs [blackstroke|cyphrion|top5|top30]  links  goto <page>", "t-muted");
        printLine("  SYSTEM   : theme <crimson|gold|obsidian|violet|next>  sfx [on|off]  stealth [on|off]", "t-muted");
        printLine("  FX / HUD : emp  glitch  matrix [on|off|green|theme]  ping [host]  hack", "t-muted");
        printLine("  TOOLKIT  : base64 [-d] <txt>  hex [-d] <txt>  rot13 <txt>  url [-d] <txt>  rev <txt>", "t-muted");
        printLine("  SECRETS  : echo <txt>  coffee  submit <flag>   (Tip: Tab autocompletes, Up/Down history)", "t-accent");
        var extras = Object.keys(customCmds);
        if (extras.length) {
          printLine("  MODULES  : " + extras.join("  "), "t-info");
        }
      }
    },
    whoami: {
      desc: "Display session identity & state",
      run: function () {
        var b = bus();
        var theme = (document.documentElement.getAttribute("data-theme") || "crimson").toUpperCase();
        var sfx = safeGet("bs_v4_sfx", "0") === "1" ? "ON" : "OFF";
        var st = document.documentElement.classList.contains("bs-stealth") ? "STEALTH" : (matrixOn ? "MATRIX" : "OVERDRIVE");
        printLine((rootUnlocked ? "root" : "op") + "@blackstroke  [" + (rootUnlocked ? "CLEARANCE: ROOT" : "CLEARANCE: ALPHA") + "]", rootUnlocked ? "t-ok" : "t-hi");
        printLine("  Page     : " + pageName() + "  |  Viewport: " + window.innerWidth + "x" + window.innerHeight, "t-muted");
        printLine("  Theme    : " + theme + "  |  FX Mode: " + st + "  |  SFX: " + sfx, "t-muted");
        printLine("  FPS      : " + (b && b.getFps ? b.getFps() : "--") + "  |  Time: " + pktNow(), "t-muted");
      }
    },
    neofetch: {
      desc: "Display ASCII emblem & system telemetry",
      run: function () {
        var b = bus();
        var theme = (document.documentElement.getAttribute("data-theme") || "crimson").toUpperCase();
        var roster = scrapeRoster();
        var ctfs = scrapeCtfs();
        var mods = b && b.modules ? Object.keys(b.modules).map(function (k) { return k.toUpperCase(); }).join(", ") : "P2";
        var art = [
          "   ____  __    ___   ________ __   ______ __________  ____  __ __ ______",
          "  / __ )/ /   /   | / ____/ //_/  / ___//_  __/ __ \\/ __ \\/ //_// ____/",
          " / __  / /   / /| |/ /   / ,<     \\__ \\  / / / /_/ / / / / ,<  / __/",
          "/ /_/ / /___/ ___ / /___/ /| |   ___/ / / / / _, _/ /_/ / /| |/ /___",
          "/_____/_____/_/  |_\\____/_/ |_|  /____/ /_/ /_/ |_|\\____/_/ |_/_____/"
        ];
        art.forEach(function (l) { printLine(l, "t-ascii"); });
        printLine("", "");
        printLine("  OS       : BLACK STROKE TACTICAL OS v5.2  [" + mods + "]", "t-hi");
        printLine("  BASE     : Karachi, PK  //  " + pktNow(), "t-muted");
        printLine("  THEME    : " + theme + "  |  MODE: " + (document.documentElement.classList.contains("bs-stealth") ? "STEALTH" : (matrixOn ? "MATRIX" : "OVERDRIVE")), "t-accent");
        printLine("  SQUAD    : " + (roster.length ? roster.length + " operators indexed" : "Run on index.html to cache") + "  |  CTFs: " + (ctfs.length || "N/A"), "t-info");
        printLine("  PAGE     : " + pageName() + "  |  UPTIME: " + formatUptime() + "  |  FPS: " + (b && b.getFps ? b.getFps() : "--"), "t-muted");
        printLine("  CTF FLAG : " + (rootUnlocked ? "CAPTURED (" + SECRET_FLAG + ")" : "LOCKED  (hint: ls -> cat blackstroke.key)"), rootUnlocked ? "t-ok" : "t-warn");
      }
    },
    ls: {
      desc: "List virtual files",
      run: function () {
        var names = Object.keys(getVfs());
        printLine("total " + names.length + "  (try: cat <filename>)", "t-muted");
        printLine(names.map(function (n) {
          if (n.indexOf(".key") !== -1) return '<span class="t-warn">' + escHtml(n) + '</span>';
          if (n.indexOf(".html") !== -1) return '<span class="t-info">' + escHtml(n) + '</span>';
          return escHtml(n);
        }).join("    "), "", true);
      }
    },
    dir: { desc: "Alias for ls", run: function () { BUILTINS.ls.run(); } },
    cat: {
      desc: "Read a virtual file",
      run: function (args) {
        var fn = (args[0] || "").trim().toLowerCase();
        var vfs = getVfs();
        if (!fn) { printLine("Usage: cat <file>   (run 'ls' to see files)", "t-warn"); return; }
        if (!vfs[fn]) { printLine("cat: " + fn + ": No such file", "t-err"); return; }
        vfs[fn].split("\n").forEach(function (l) {
          printLine(l, fn === "blackstroke.key" ? "t-warn" : "t-muted");
        });
      }
    },
    roster: {
      desc: "List squad operators",
      run: function () {
        var list = scrapeRoster();
        if (!list.length) {
          printLine("No cached roster yet. Jump to index.html ('goto home') to index live cards.", "t-warn");
          return;
        }
        printLine("=== CORE ROSTER (" + list.length + " OPERATORS) ===", "t-hi");
        list.forEach(function (op) {
          printLine("  [" + op.id + "] " + op.name + "  —  " + op.role, "t-accent");
        });
      }
    },
    ctfs: {
      desc: "Query 2026 CTF campaigns",
      run: function (args) {
        var list = scrapeCtfs();
        if (!list.length) {
          printLine("No cached CTF cards yet. Visit index.html ('goto home') to sync live campaign data.", "t-warn");
          return;
        }
        var f = (args[0] || "all").toLowerCase();
        var filt = list.filter(function (c) {
          if (f === "all") return true;
          if (f === "blackstroke" || f === "cyphrion") return c.squad.toLowerCase() === f;
          if (f === "top5") return c.rank <= 5;
          if (f === "top30") return c.rank <= 30;
          return c.title.toLowerCase().indexOf(f) !== -1 || c.venue.toLowerCase().indexOf(f) !== -1;
        });
        printLine("=== 2026 CTF CAMPAIGNS (" + filt.length + "/" + list.length + ", filter: " + f + ") ===", "t-hi");
        if (!filt.length) { printLine("  No matches for '" + f + "'. Try: blackstroke | cyphrion | top5 | top30", "t-muted"); return; }
        filt.forEach(function (c) {
          var cls = c.rank <= 5 ? "t-ok" : (c.rank <= 30 ? "t-info" : "t-muted");
          printLine("  [" + c.id + "] [" + c.squad + "] " + c.title + "  ->  " + c.rankText, cls);
        });
      }
    },
    links: {
      desc: "Clickable deck & GitHub endpoints",
      run: function () {
        printLine("=== BLACK STROKE // ENDPOINTS ===", "t-hi");
        printLine('  [LOCAL]  <a href="index.html">index.html</a> — Command Deck', "", true);
        printLine('  [LOCAL]  <a href="learn.html">learn.html</a> — Learning Hub', "", true);
        printLine('  [LOCAL]  <a href="compiler.html">compiler.html</a> — Compiler IDE', "", true);
        printLine('  [GITHUB] <a href="https://github.com/team-blackstroke" target="_blank" rel="noopener">github.com/team-blackstroke</a>', "", true);
      }
    },
    theme: {
      desc: "Switch deck theme",
      run: function (args) {
        var res = switchTheme(args[0] || "list");
        printLine(res, res.indexOf("Unknown") === 0 ? "t-err" : "t-accent");
      }
    },
    goto: {
      desc: "Navigate pages or sections",
      run: function (args) {
        var dest = (args[0] || "").toLowerCase();
        var isIdx = document.body.classList.contains("bs-page-index");
        if (dest === "home" || dest === "index") { window.location.href = "index.html"; return; }
        if (dest === "roster") { closeTerm(); window.location.href = isIdx ? "#roster" : "index.html#roster"; return; }
        if (dest === "ctfs" || dest === "campaigns") { closeTerm(); window.location.href = isIdx ? "#campaigns" : "index.html#campaigns"; return; }
        if (dest === "learn") { window.location.href = "learn.html"; return; }
        if (dest === "compiler" || dest === "ide") { window.location.href = "compiler.html"; return; }
        if (dest === "github") { window.open("https://github.com/team-blackstroke", "_blank", "noopener"); printLine("Opened github.com/team-blackstroke", "t-ok"); return; }
        printLine("Usage: goto <home|roster|ctfs|learn|compiler|github>", "t-warn");
      }
    },
    emp: {
      desc: "Fire EMP shockwave across screen",
      run: function () { fireEmp(); printLine("EMP pulse discharged across viewport.", "t-accent"); }
    },
    pulse: { desc: "Alias for emp", run: function () { BUILTINS.emp.run(); } },
    glitch: {
      desc: "Trigger safe chromatic glitch wave",
      run: function () { triggerGlitch(); printLine("Signal distortion burst executed.", "t-accent"); }
    },
    matrix: {
      desc: "Toggle Matrix rain canvas (on|off|green|theme)",
      run: function (args) {
        var a = (args[0] || "").toLowerCase();
        var msg = "";
        if (a === "off" || a === "stop") msg = setMatrix(false);
        else if (a === "green") msg = setMatrix(true, true);
        else if (a === "theme") msg = setMatrix(true, false);
        else if (a === "on" || a === "start") msg = setMatrix(true, matrixGreen);
        else msg = setMatrix(!matrixOn, matrixGreen);
        printLine(msg, "t-ok");
      }
    },
    sfx: {
      desc: "Toggle Web Audio synth SFX (on|off)",
      run: function (args) {
        var a = (args[0] || "").toLowerCase();
        var cur = safeGet("bs_v4_sfx", "0") === "1";
        var want = a === "on" ? true : (a === "off" ? false : !cur);
        var btn = document.getElementById("bs-dk-sfx");
        if (btn && want !== cur) btn.click();
        else { safeSet("bs_v4_sfx", want ? "1" : "0"); }
        printLine("UI Synth SFX: " + (want ? "ON" : "OFF"), want ? "t-ok" : "t-muted");
      }
    },
    stealth: {
      desc: "Toggle calm Stealth FX mode (on|off)",
      run: function (args) {
        var a = (args[0] || "").toLowerCase();
        var cur = document.documentElement.classList.contains("bs-stealth");
        var want = a === "on" ? true : (a === "off" ? false : !cur);
        if (want && matrixOn) setMatrix(false);
        safeSet("bs_v4_stealth", want ? "1" : "0");
        document.documentElement.classList.toggle("bs-stealth", want);
        printLine("FX Mode: " + (want ? "STEALTH (calm)" : "OVERDRIVE (full HUD)"), want ? "t-muted" : "t-accent");
      }
    },
    ping: {
      desc: "Animated ICMP telemetry ping",
      run: function (args) {
        var host = (args[0] || "blackstroke.ops").replace(/[^a-zA-Z0-9._:-]/g, "");
        printLine("PING " + host + " (127.10.26.42): 56 data bytes", "t-info");
        var seq = 1;
        function send() {
          var rtt = (8 + Math.random() * 14).toFixed(1);
          printLine("64 bytes from 127.10.26.42: icmp_seq=" + seq + " ttl=57 time=" + rtt + " ms", "t-ok");
          playSfx("ping");
          if (seq < 4) { seq++; setTimeout(send, 260); }
          else { printLine("--- " + host + " ping statistics: 4 packets transmitted, 4 received, 0% loss ---", "t-muted"); }
        }
        setTimeout(send, 180);
      }
    },
    base64: {
      desc: "Encode/decode Base64 (-d to decode)",
      run: function (args, rawArg) {
        if (!args.length) { printLine("Usage: base64 <text>  OR  base64 -d <b64>", "t-warn"); return; }
        var dec = args[0] === "-d" || args[0] === "dec" || args[0] === "decode";
        var payload = dec ? rawArg.replace(/^\S+\s+/, "") : rawArg;
        if (!payload) { printLine("Provide text after flag.", "t-warn"); return; }
        try {
          var out = dec ? b64ToUtf8(payload) : utf8ToB64(payload);
          printLine((dec ? "DECODED > " : "BASE64  > ") + out, "t-ok");
        } catch (e) { printLine("[ERROR] Invalid Base64 input.", "t-err"); }
      }
    },
    hex: {
      desc: "Encode/decode UTF-8 Hex (-d to decode)",
      run: function (args, rawArg) {
        if (!args.length) { printLine("Usage: hex <text>  OR  hex -d <hex bytes>", "t-warn"); return; }
        var dec = args[0] === "-d" || args[0] === "dec" || args[0] === "decode";
        var payload = dec ? rawArg.replace(/^\S+\s+/, "") : rawArg;
        try {
          var out = dec ? hexToStr(payload) : strToHex(payload);
          printLine((dec ? "ASCII > " : "HEX   > ") + out, "t-ok");
        } catch (e) { printLine("[ERROR] Invalid Hex input (use even hex pairs).", "t-err"); }
      }
    },
    rot13: {
      desc: "ROT13 cipher transform",
      run: function (args, rawArg) {
        if (!rawArg) { printLine("Usage: rot13 <text>", "t-warn"); return; }
        printLine("ROT13 > " + rot13(rawArg), "t-ok");
      }
    },
    url: {
      desc: "URL encode/decode (-d to decode)",
      run: function (args, rawArg) {
        if (!args.length) { printLine("Usage: url <text>  OR  url -d <encoded>", "t-warn"); return; }
        var dec = args[0] === "-d" || args[0] === "dec" || args[0] === "decode";
        var payload = dec ? rawArg.replace(/^\S+\s+/, "") : rawArg;
        try { printLine((dec ? "URLDEC > " : "URLENC > ") + (dec ? decodeURIComponent(payload) : encodeURIComponent(payload)), "t-ok"); }
        catch (e) { printLine("[ERROR] Malformed URL encoding.", "t-err"); }
      }
    },
    rev: {
      desc: "Reverse text string",
      run: function (args, rawArg) {
        if (!rawArg) { printLine("Usage: rev <text>", "t-warn"); return; }
        printLine(rawArg.split("").reverse().join(""), "t-ok");
      }
    },
    echo: {
      desc: "Print text to terminal",
      run: function (args, rawArg) { printLine(rawArg, ""); }
    },
    date: {
      desc: "Current PKT & UTC timestamps",
      run: function () {
        printLine("PKT : " + pktNow(), "t-info");
        printLine("UTC : " + new Date().toISOString().replace("T", " ").slice(0, 19) + " UTC", "t-muted");
      }
    },
    time: { desc: "Alias for date", run: function () { BUILTINS.date.run(); } },
    uptime: { desc: "Session uptime", run: function () { printLine("Session uptime: " + formatUptime(), "t-info"); } },
    clear: {
      desc: "Clear terminal output",
      run: function () { var o = getOut(); if (o) o.innerHTML = ""; }
    },
    cls: { desc: "Alias for clear", run: function () { BUILTINS.clear.run(); } },
    exit: { desc: "Close terminal", run: function () { closeTerm(); } },
    close: { desc: "Alias for exit", run: function () { closeTerm(); } },
    submit: {
      desc: "Submit mini-CTF flag",
      run: function (args) {
        var attempt = (args[0] || "").trim();
        if (!attempt) { printLine("Usage: submit BS{...}   (Hint: ls -> cat blackstroke.key)", "t-warn"); return; }
        if (attempt === SECRET_FLAG) {
          rootUnlocked = true;
          safeSet(FLAG_KEY, "1");
          syncPromptUI();
          triggerGlitch();
          fireToast("FLAG CAPTURED // ROOT", "Clearance elevated to root@blackstroke.", "xp", 3800);
          printLine("ACCESS GRANTED! Flag accepted: " + SECRET_FLAG, "t-ok");
          printLine("Prompt upgraded -> root@blackstroke:~#", "t-hi");
        } else {
          printLine("INVALID FLAG: " + attempt + "  (Decode chain: ROT13 -> BASE64)", "t-err");
        }
      }
    },
    flag: {
      desc: "Mini-CTF hint",
      run: function () {
        if (rootUnlocked) printLine("Already captured: " + SECRET_FLAG, "t-ok");
        else printLine("Check the virtual filesystem: 'ls' then 'cat blackstroke.key'", "t-warn");
      }
    },
    sudo: {
      desc: "Attempt privilege escalation",
      run: function () {
        if (rootUnlocked) printLine("You already hold root clearance.", "t-ok");
        else printLine("Permission denied: op is not in sudoers. Try cracking 'blackstroke.key' instead.", "t-err");
      }
    },
    rm: {
      desc: "Don't even think about it",
      run: function () {
        fireEmp();
        printLine("SAFEGUARD TRIGGERED: Deck armor absorbed delete request. Nice try.", "t-err");
      }
    },
    hack: {
      desc: "Run theatrical recon sequence",
      run: function () {
        var steps = [
          "[1/4] Initializing packet sweep across local constellation...",
          "[2/4] Fingerprinting active HUD theme & telemetry bus...",
          "[3/4] Enumerating 2026 squad signatures & encrypted keys...",
          "[4/4] COMPLETE — Zero vulnerabilities. (Okay, maybe check blackstroke.key)"
        ];
        steps.forEach(function (st, idx) {
          setTimeout(function () {
            printLine(st, idx === 3 ? "t-ok" : "t-accent");
            playSfx("ping");
            if (idx === 3) fireEmp();
          }, idx * 240);
        });
      }
    },
    coffee: {
      desc: "Dispense late-night CTF fuel",
      run: function () {
        ["    ( (", "     ) )", "  ........", "  |      |]", "  \\      /", "   `----'  // STAY SHARP, OPERATIVE."].forEach(function (l) {
          printLine(l, "t-warn");
        });
      }
    },
    konami: {
      desc: "Easter egg hint",
      run: function () { printLine("Phase 5 unlocks full Konami overdrive. Stand by.", "t-accent"); }
    }
  };

  function allCmdNames() {
    var set = {};
    Object.keys(BUILTINS).forEach(function (k) { set[k] = true; });
    Object.keys(customCmds).forEach(function (k) { set[k] = true; });
    return Object.keys(set).sort();
  }

  function execCommand(raw) {
    var line = String(raw || "").trim();
    if (!line) return;
    history.push(line);
    if (history.length > 40) history = history.slice(-40);
    safeSet(HIST_KEY, JSON.stringify(history));
    histIdx = history.length;

    printLine('<span class="' + (rootUnlocked ? "bs-tm-p-root" : "bs-tm-p-tag") + '">' + escHtml(promptLabel()) + '</span> ' + escHtml(line), "t-cmd", true);

    var m = line.match(/^(\S+)(?:\s+([\s\S]*))?$/);
    if (!m) return;
    var cmd = m[1].toLowerCase();
    var rawArg = (m[2] || "").trim();
    var args = rawArg ? rawArg.split(/\s+/) : [];

    var handler = customCmds[cmd] || BUILTINS[cmd];
    if (handler && typeof handler.run === "function") {
      try { handler.run(args, rawArg); }
      catch (e) { printLine("[RUNTIME ERROR] " + (e && e.message ? e.message : String(e)), "t-err"); }
    } else {
      printLine("Command not found: '" + cmd + "'. Type 'help' or press Tab.", "t-err");
    }
  }

  /* ---------- Autocomplete ---------- */
  function updateHint(val) {
    var hint = document.getElementById("bs-v5-term-hint");
    if (!hint) return;
    var v = (val || "").trim();
    if (!v || v.indexOf(" ") !== -1) { hint.classList.remove("is-vis"); return; }
    var matches = allCmdNames().filter(function (c) { return c.indexOf(v.toLowerCase()) === 0; });
    if (matches.length > 1) {
      hint.textContent = "TAB -> " + matches.slice(0, 10).join("   ");
      hint.classList.add("is-vis");
    } else {
      hint.classList.remove("is-vis");
    }
  }

  function handleTab(inp) {
    var val = inp.value;
    var parts = val.split(/\s+/);
    if (parts.length <= 1) {
      var pref = (parts[0] || "").toLowerCase();
      var matches = allCmdNames().filter(function (c) { return c.indexOf(pref) === 0; });
      if (matches.length === 1) { inp.value = matches[0] + " "; updateHint(""); }
      else if (matches.length > 1) { printLine(matches.join("   "), "t-info"); updateHint(val); }
      return;
    }
    var cmd = parts[0].toLowerCase();
    var argPref = (parts[1] || "").toLowerCase();
    var pool = [];
    if (cmd === "theme") pool = ["crimson", "gold", "obsidian", "violet", "next"];
    else if (cmd === "goto") pool = ["home", "roster", "ctfs", "learn", "compiler", "github"];
    else if (cmd === "cat") pool = Object.keys(getVfs());
    else if (cmd === "matrix") pool = ["on", "off", "green", "theme"];
    else if (cmd === "ctfs") pool = ["all", "blackstroke", "cyphrion", "top5", "top30"];
    else if (cmd === "sfx" || cmd === "stealth") pool = ["on", "off"];
    var sub = pool.filter(function (x) { return x.indexOf(argPref) === 0; });
    if (sub.length === 1) inp.value = cmd + " " + sub[0];
    else if (sub.length > 1) printLine(sub.join("   "), "t-info");
  }

  /* ---------- Mount Terminal UI & Dock Trigger ---------- */
  function openTerm() {
    var box = document.getElementById("bs-v5-term");
    var scrim = document.getElementById("bs-v5-term-scrim");
    if (!box || !scrim) return;
    isOpen = true;
    scrim.classList.add("is-open");
    box.classList.add("is-open");
    playSfx("lock");
    var inp = document.getElementById("bs-v5-term-input");
    if (inp) setTimeout(function () { inp.focus(); }, 60);
  }
  function closeTerm() {
    var box = document.getElementById("bs-v5-term");
    var scrim = document.getElementById("bs-v5-term-scrim");
    if (!box || !scrim) return;
    isOpen = false;
    scrim.classList.remove("is-open");
    box.classList.remove("is-open");
  }
  function toggleTerm() {
    if (isOpen) closeTerm();
    else openTerm();
  }

  function mountTerminal() {
    if (document.getElementById("bs-v5-term")) return;
    history = safeJsonGet(HIST_KEY, []);
    histIdx = history.length;
    rootUnlocked = safeGet(FLAG_KEY, "0") === "1";

    var scrim = document.createElement("div");
    scrim.id = "bs-v5-term-scrim";
    scrim.addEventListener("click", closeTerm);
    document.body.appendChild(scrim);

    var term = document.createElement("div");
    term.id = "bs-v5-term";
    term.setAttribute("role", "dialog");
    term.setAttribute("aria-label", "BLACK STROKE Terminal");
    term.innerHTML =
      '<div class="bs-tm-head">' +
        '<span class="bs-tm-title"><span class="bs-tm-dot"></span>BLACKSTROKE // SHELL v5.2</span>' +
        '<div class="bs-tm-actions">' +
          '<button type="button" class="bs-tm-chip" data-cmd="help">HELP</button>' +
          '<button type="button" class="bs-tm-chip bs-tm-hide-sm" data-cmd="neofetch">FETCH</button>' +
          '<button type="button" class="bs-tm-chip bs-tm-hide-sm" data-cmd="roster">ROSTER</button>' +
          '<button type="button" class="bs-tm-chip bs-tm-hide-sm" data-cmd="ctfs">CTFS</button>' +
          '<button type="button" class="bs-tm-chip" data-cmd="matrix">MATRIX</button>' +
          '<button type="button" class="bs-tm-chip bs-tm-hide-sm" data-cmd="glitch">GLITCH</button>' +
          '<button type="button" class="bs-tm-chip bs-tm-hide-sm" data-cmd="clear">CLR</button>' +
          '<button type="button" class="bs-tm-chip is-close" id="bs-tm-x">ESC</button>' +
        '</div>' +
      '</div>' +
      '<div id="bs-v5-term-out"></div>' +
      '<div id="bs-v5-term-hint"></div>' +
      '<div class="bs-tm-inbar">' +
        '<span id="bs-v5-term-prompt">' + escHtml(promptLabel()) + '</span>' +
        '<input id="bs-v5-term-input" type="text" placeholder="Type help, neofetch, matrix, ctfs, base64 ... (Tab completes)" autocomplete="off" spellcheck="false" />' +
      '</div>';
    document.body.appendChild(term);
    syncPromptUI();

    term.querySelectorAll(".bs-tm-chip[data-cmd]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        execCommand(btn.getAttribute("data-cmd"));
        var i = document.getElementById("bs-v5-term-input");
        if (i) i.focus();
      });
    });
    document.getElementById("bs-tm-x").addEventListener("click", closeTerm);

    var inp = document.getElementById("bs-v5-term-input");
    inp.addEventListener("input", function () { updateHint(inp.value); });
    inp.addEventListener("keydown", function (e) {
      if (e.key === "Enter") {
        e.preventDefault();
        var v = inp.value;
        inp.value = "";
        draftLine = "";
        updateHint("");
        execCommand(v);
      } else if (e.key === "Tab") {
        e.preventDefault();
        handleTab(inp);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (histIdx === history.length) draftLine = inp.value;
        if (histIdx > 0) { histIdx--; inp.value = history[histIdx] || ""; }
        updateHint(inp.value);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        if (histIdx < history.length - 1) { histIdx++; inp.value = history[histIdx] || ""; }
        else { histIdx = history.length; inp.value = draftLine; }
        updateHint(inp.value);
      } else if (e.ctrlKey && e.key.toLowerCase() === "l") {
        e.preventDefault();
        BUILTINS.clear.run();
      } else if (e.ctrlKey && e.key.toLowerCase() === "c") {
        e.preventDefault();
        printLine(promptLabel() + " " + inp.value + "^C", "t-muted");
        inp.value = "";
        updateHint("");
      } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
        playSfx("key");
      }
    });

    // Welcome banner
    printLine("BLACK STROKE // TACTICAL SHELL v5.2  [" + pageName().toUpperCase() + "]", "t-hi");
    printLine("Press [` / ~] or ESC to toggle. Type 'help' for toolkit, 'matrix' for rain, or 'ls' for a hidden key.", "t-muted");
    printLine("", "");
  }

  function mountDockButton() {
    if (document.getElementById("bs-dk-term")) return;
    var dock = document.getElementById("bs-v4-dock");
    if (!dock) return;
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "bs-dk-btn";
    btn.id = "bs-dk-term";
    btn.title = "Drop-Down Terminal (` / ~)";
    btn.textContent = "TERM ~";
    btn.addEventListener("click", toggleTerm);
    var cmdBtn = document.getElementById("bs-dk-cmd");
    if (cmdBtn) dock.insertBefore(btn, cmdBtn);
    else dock.appendChild(btn);
  }

  function bindHotkeys() {
    document.addEventListener("keydown", function (e) {
      if (e.code === "Backquote") {
        var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : "";
        var editing = tag === "input" || tag === "textarea" || tag === "select" || (e.target && e.target.isContentEditable);
        var inTermInput = e.target && e.target.id === "bs-v5-term-input";
        if (e.ctrlKey || !editing || (inTermInput && !e.target.value)) {
          e.preventDefault();
          toggleTerm();
        }
        return;
      }
      if (e.key === "Escape" && isOpen) {
        var cmdBg = document.getElementById("bs-v4-cmd-bg");
        var dosBg = document.getElementById("bs-v4-dossier-bg");
        if ((cmdBg && cmdBg.classList.contains("is-open")) || (dosBg && dosBg.classList.contains("is-open"))) return;
        closeTerm();
      }
    });
  }

  function registerApi() {
    window.BS5 = window.BS5 || { modules: {} };
    window.BS5.modules = window.BS5.modules || {};
    window.BS5.modules.p2 = true;
    window.BS5.term = {
      open: openTerm,
      close: closeTerm,
      toggle: toggleTerm,
      exec: execCommand,
      print: printLine,
      setMatrix: setMatrix,
      glitch: triggerGlitch,
      isRoot: function () { return rootUnlocked; },
      registerCmd: function (name, desc, fn) {
        if (!name || typeof fn !== "function") return;
        customCmds[name.toLowerCase()] = { desc: desc || "Module command", run: fn };
      }
    };
  }

  function init() {
    mountTerminal();
    mountDockButton();
    setTimeout(mountDockButton, 350);
    bindHotkeys();
    registerApi();
    if (document.body.classList.contains("bs-page-index")) {
      setTimeout(function () { scrapeRoster(); scrapeCtfs(); }, 600);
    }
    setTimeout(function () {
      fireToast("PHASE 2 // ONLINE", "Terminal shell ready — tap [` / ~] or TERM ~.", "", 2800);
    }, 1750);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();