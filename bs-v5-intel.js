/* ==========================================================================
   BLACK STROKE v5 — PHASE 3 (PATCHED): SVG ANALYTICS, COMPARE & DOSSIERS
   Fixes insertBefore parent mismatch, isolates errors & retries term cmds.
   ========================================================================== */
(function () {
  "use strict";

  var ROSTER_CACHE = "bs_v5_cache_roster";
  var CTF_CACHE = "bs_v5_cache_ctfs";
  var COLLAPSE_KEY = "bs_v5_an_collapsed";

  var rosterData = [];
  var ctfData = [];
  var rosterEls = [];
  var ctfEls = [];
  var campGrid = null;
  var sumCard = null;

  var activeFilter = "all";
  var activeTierFilter = null;
  var searchQuery = "";
  var sortMode = "default";
  var viewMode = "grid";
  var compareMode = false;
  var selectedCmp = [];
  var modalCtx = null;
  var bootErrs = [];

  function safeGet(k, d) { try { var v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } }
  function safeSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function safeJsonGet(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }

  function bus() { return window.BS5 || null; }
  function playSfx(name) { var b = bus(); if (b && b.sfx && b.sfx[name]) b.sfx[name](); }
  function fireToast(t, m, k, ms) { var b = bus(); if (b && b.toast) b.toast(t, m, k, ms); }

  function runSafe(label, fn) {
    try { fn(); }
    catch (e) {
      var msg = label + ": " + (e && e.message ? e.message : String(e));
      bootErrs.push(msg);
      if (window.console && console.error) console.error("[BS5 P3]", msg, e);
    }
  }

  function escHtml(s) {
    return String(s || "").replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }
  function copyText(txt, label) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).catch(function () {});
    }
    fireToast("CLIPBOARD // COPIED", label || "Copied to clipboard.", "", 1900);
    playSfx("ping");
  }

  function isIndexLike() {
    if (document.body && document.body.classList.contains("bs-page-index")) return true;
    if (ctfEls.length > 0 || rosterEls.length > 0) return true;
    var p = (window.location.pathname || "").toLowerCase();
    return p === "" || /\/(index\.html)?$/.test(p);
  }

  /* ---------- Scoring & Role Matrix Helpers ---------- */
  function rankStrength(rk) {
    if (!rk || rk >= 999) return 24;
    if (rk <= 1) return 98;
    if (rk <= 10) return Math.round(96 - (rk - 1) * 1.4);
    if (rk <= 50) return Math.round(83 - (rk - 10) * 0.45);
    if (rk <= 300) return Math.round(65 - (rk - 50) * 0.10);
    return Math.max(26, Math.round(40 - Math.min(rk - 300, 1400) * 0.01));
  }
  function tierBucket(rk) {
    if (rk <= 5) return "podium";
    if (rk <= 30) return "top30";
    if (rk <= 250) return "contender";
    return "deployed";
  }
  function buildRoleMatrix(roleStr, idx) {
    var r = (roleStr || "").toLowerCase();
    var axes = [
      { key: "CMD", label: "STRATEGY", v: 74 },
      { key: "WEB", label: "WEB / APP", v: 76 },
      { key: "CRY", label: "CRYPTO", v: 72 },
      { key: "FOR", label: "FORENSICS", v: 70 },
      { key: "NET", label: "NET / RECON", v: 75 },
      { key: "OPS", label: "TEAMPLAY", v: 84 }
    ];
    if (/founder|lead/.test(r)) {
      axes[0].v = 94; axes[4].v = 88; axes[5].v = 95; axes[1].v = 86; axes[2].v = 78; axes[3].v = 80;
    } else if (/co-?lead/.test(r)) {
      axes[0].v = 88; axes[1].v = 84; axes[2].v = 82; axes[3].v = 78; axes[4].v = 82; axes[5].v = 92;
    } else if (/web|pwn|offens/.test(r)) {
      axes[1].v = 92; axes[0].v = 78; axes[4].v = 84; axes[2].v = 74; axes[3].v = 72; axes[5].v = 86;
    } else if (/crypto|math|rev/.test(r)) {
      axes[2].v = 92; axes[3].v = 84; axes[1].v = 76; axes[4].v = 74; axes[0].v = 78; axes[5].v = 84;
    } else if (/foren|osint|net|blue|soc/.test(r)) {
      axes[3].v = 90; axes[4].v = 90; axes[0].v = 80; axes[1].v = 74; axes[2].v = 72; axes[5].v = 86;
    } else {
      var shift = (idx % 3) * 5;
      axes[1].v = 78 + shift;
      axes[2].v = 72 + ((idx + 1) % 3) * 6;
      axes[3].v = 74 + ((idx + 2) % 3) * 5;
      axes[4].v = 80 + shift;
      axes[5].v = 88;
      axes[0].v = 76 + (idx % 2) * 6;
    }
    return axes;
  }

  /* ---------- Live DOM Parsing ---------- */
  function parseRosterCards() {
    var els = Array.from(document.querySelectorAll(".bs-v4-roster"));
    if (!els.length) {
      rosterEls = [];
      rosterData = safeJsonGet(ROSTER_CACHE, []);
      return;
    }
    rosterEls = els;
    rosterData = els.map(function (card, idx) {
      var num = String(idx + 1).padStart(2, "0");
      var img = card.querySelector("img");
      var roleEl = card.querySelector(".bs-v4-op-role");
      var nameEl = card.querySelector(".bs-v4-op-name");
      var roleTxt = roleEl ? (roleEl.getAttribute("data-bs-orig") || roleEl.textContent.trim()) : "OPERATOR";
      var nameTxt = nameEl ? nameEl.textContent.trim() : "Operator " + (idx + 1);
      var descTxt = "";
      card.querySelectorAll("p, div, span").forEach(function (el) {
        if (el.children.length > 0 || el.closest(".bs-v4-strip, .bs-v4-footline, .bs-op-ring")) return;
        if (el === roleEl || el === nameEl || el.classList.contains("bs-v4-wm") || el.classList.contains("bs-v5-hover-tag")) return;
        var t = (el.textContent || "").trim();
        if (t.length > descTxt.length && t.length < 220) descTxt = t;
      });
      var hm = nameTxt.match(/\(([^)]+)\)/);
      var handle = hm ? hm[1] : "";
      if (!card.querySelector(".bs-v5-hover-tag")) {
        var tag = document.createElement("span");
        tag.className = "bs-v5-hover-tag";
        tag.setAttribute("aria-hidden", "true");
        tag.textContent = "DOSSIER \u2197";
        card.appendChild(tag);
      }
      return {
        idx: idx,
        id: "OP-" + num,
        num: num,
        name: nameTxt,
        role: roleTxt,
        desc: descTxt || "Core squad operative & competitive CTF contributor.",
        handle: handle,
        img: img ? img.getAttribute("src") : ""
      };
    });
    safeSet(ROSTER_CACHE, JSON.stringify(rosterData));
  }

  function parseCtfCards() {
    var all = Array.from(document.querySelectorAll(".bs-v4-ctf"));
    var real = all.filter(function (c) { return c.getAttribute("data-bs-generated") !== "1"; });
    if (!real.length) {
      ctfEls = [];
      ctfData = safeJsonGet(CTF_CACHE, []);
      return;
    }
    ctfEls = real;
    campGrid = real[0].parentElement;
    sumCard = campGrid ? campGrid.querySelector('[data-bs-generated="1"]') : null;

    ctfData = real.map(function (card, idx) {
      var num = String(idx + 1).padStart(2, "0");
      card.setAttribute("data-bs-orig-idx", String(idx));
      card.setAttribute("data-bs-p3-idx", String(idx));

      var squad = (card.getAttribute("data-bs-squad") || "blackstroke").toLowerCase();
      var rk = parseInt(card.getAttribute("data-bs-rank") || "999", 10);
      var lit = parseInt(card.getAttribute("data-bs-lit") || "3", 10);
      var tierLbl = card.getAttribute("data-bs-tierlbl") || "TIER // DEPLOYED";
      var rankPill = card.querySelector(".bs-rank-pill");
      var rankTxt = rankPill ? (rankPill.getAttribute("data-bs-orig") || rankPill.textContent.trim()) : "TEAM ENTRY";

      var lines = [];
      card.querySelectorAll("h3, h4, p, div, span").forEach(function (el) {
        if (el.children.length > 0 || el.closest(".bs-v4-heatbar, .bs-v4-glare")) return;
        if (el.classList.contains("bs-v4-wm") || el.classList.contains("bs-squad-tag") || el.classList.contains("bs-rank-pill") || el.classList.contains("bs-v5-cmp-pick")) return;
        var t = (el.textContent || "").trim();
        if (t && lines.indexOf(t) === -1) lines.push(t);
      });

      if (!card.querySelector(".bs-v5-cmp-pick")) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "bs-v5-cmp-pick";
        btn.title = "Select to compare 2 campaigns";
        btn.textContent = "VS";
        btn.addEventListener("click", function (e) {
          e.stopPropagation();
          toggleCompareIdx(idx);
        });
        card.appendChild(btn);
      }

      return {
        idx: idx,
        id: "OPS-" + num,
        num: num,
        title: lines[0] || "2026 CTF Campaign " + num,
        venue: lines[1] || "Competitive Cybersecurity Event",
        squad: squad,
        rank: rk,
        rankText: rankTxt,
        lit: lit,
        tierLbl: tierLbl,
        bucket: tierBucket(rk),
        score: rankStrength(rk),
        searchBlob: (lines.join(" ") + " " + squad + " " + rankTxt + " " + tierLbl).toLowerCase()
      };
    });
    safeSet(CTF_CACHE, JSON.stringify(ctfData));
  }

  function computeStats(list) {
    var s = { total: list.length, bs: 0, cyp: 0, oth: 0, podium: 0, top30: 0, contender: 0, deployed: 0, bestRank: 999 };
    list.forEach(function (c) {
      if (c.squad === "blackstroke") s.bs++;
      else if (c.squad === "cyphrion") s.cyp++;
      else s.oth++;
      if (c.bucket === "podium") s.podium++;
      else if (c.bucket === "top30") s.top30++;
      else if (c.bucket === "contender") s.contender++;
      else s.deployed++;
      if (c.rank < s.bestRank) s.bestRank = c.rank;
    });
    return s;
  }

  /* ---------- SVG Analytics Panel ---------- */
  function mountAnalyticsPanel() {
    if (!campGrid || !campGrid.parentNode || !ctfData.length) return;
    if (document.getElementById("bs-v5-analytics")) return;

    var st = computeStats(ctfData);
    var total = Math.max(1, st.total);
    var C = 2 * Math.PI * 42;

    function segArc(val, offsetFrac, strokeColor, filterKey, label) {
      if (val <= 0) return "";
      var len = (val / total) * C;
      var dash = Math.max(2, len - 2) + " " + C;
      var off = -(offsetFrac * C);
      return '<circle class="bs-donut-seg" cx="60" cy="60" r="42" stroke="' + strokeColor + '" ' +
             'stroke-dasharray="' + dash.toFixed(2) + '" stroke-dashoffset="' + off.toFixed(2) + '" ' +
             'transform="rotate(-90 60 60)" data-flt="' + filterKey + '"><title>' + escHtml(label + ": " + val) + '</title></circle>';
    }

    var o1 = 0;
    var o2 = st.bs / total;
    var o3 = (st.bs + st.cyp) / total;
    var donutSvg =
      '<svg class="bs-donut-svg" viewBox="0 0 120 120" aria-label="Squad Split">' +
        '<circle cx="60" cy="60" r="42" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="13"/>' +
        segArc(st.bs, o1, "var(--bs-accent-2)", "blackstroke", "BLACKSTROKE") +
        segArc(st.cyp, o2, "#38bdf8", "cyphrion", "CYPHRION") +
        segArc(st.oth, o3, "#94a3b8", "all", "OTHER") +
        '<text x="60" y="57" text-anchor="middle" fill="#ffffff" font-family="var(--bs-font-display)" font-size="23" font-weight="700">' + st.total + '</text>' +
        '<text x="60" y="72" text-anchor="middle" fill="var(--bs-accent-2)" font-family="var(--bs-font-mono)" font-size="7.5" font-weight="800" letter-spacing="1.2">CAMPAIGNS</text>' +
      '</svg>';

    var W = 420, H = 126, padL = 32, padR = 16, padT = 18, padB = 26;
    var innerW = W - padL - padR;
    var innerH = H - padT - padB;
    var denom = Math.max(1, ctfData.length - 1);
    var pts = ctfData.map(function (c, i) {
      var x = padL + (i / denom) * innerW;
      var y = padT + (1 - c.score / 100) * innerH;
      return { x: x, y: y, c: c };
    });
    var linePath = pts.map(function (p, i) { return (i === 0 ? "M" : "L") + p.x.toFixed(1) + "," + p.y.toFixed(1); }).join(" ");
    var areaPath = linePath + " L" + pts[pts.length - 1].x.toFixed(1) + "," + (padT + innerH).toFixed(1) + " L" + pts[0].x.toFixed(1) + "," + (padT + innerH).toFixed(1) + " Z";
    var nodesSvg = pts.map(function (p) {
      var col = p.c.squad === "cyphrion" ? "#38bdf8" : "var(--bs-accent-2)";
      return '<circle class="bs-spark-node" cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="4.8" fill="' + col + '" stroke="#08060c" stroke-width="2" data-idx="' + p.c.idx + '"></circle>' +
             '<text x="' + p.x.toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle" fill="rgba(255,255,255,0.42)" font-size="8" font-family="var(--bs-font-mono)">' + p.c.num + '</text>';
    }).join("");

    var sparkSvg =
      '<svg class="bs-spark-svg" viewBox="0 0 ' + W + ' ' + H + '" aria-label="2026 Campaign Trajectory">' +
        '<defs><linearGradient id="bsSparkFill" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="var(--bs-accent-2)" stop-opacity="0.38"/>' +
          '<stop offset="100%" stop-color="var(--bs-accent)" stop-opacity="0.0"/>' +
        '</linearGradient></defs>' +
        '<line x1="' + padL + '" y1="' + padT + '" x2="' + (W - padR) + '" y2="' + padT + '" stroke="rgba(255,255,255,0.09)" stroke-dasharray="3 4"/>' +
        '<line x1="' + padL + '" y1="' + (padT + innerH * 0.5).toFixed(1) + '" x2="' + (W - padR) + '" y2="' + (padT + innerH * 0.5).toFixed(1) + '" stroke="rgba(255,255,255,0.07)" stroke-dasharray="3 4"/>' +
        '<line x1="' + padL + '" y1="' + (padT + innerH).toFixed(1) + '" x2="' + (W - padR) + '" y2="' + (padT + innerH).toFixed(1) + '" stroke="rgba(255,255,255,0.14)"/>' +
        '<text x="4" y="' + (padT + 3) + '" fill="rgba(255,255,255,0.42)" font-size="7.5" font-family="var(--bs-font-mono)">TOP</text>' +
        '<text x="4" y="' + (padT + innerH * 0.5 + 3).toFixed(1) + '" fill="rgba(255,255,255,0.34)" font-size="7.5" font-family="var(--bs-font-mono)">MID</text>' +
        '<text x="4" y="' + (padT + innerH + 3).toFixed(1) + '" fill="rgba(255,255,255,0.34)" font-size="7.5" font-family="var(--bs-font-mono)">OPS</text>' +
        '<path d="' + areaPath + '" fill="url(#bsSparkFill)"/>' +
        '<path d="' + linePath + '" fill="none" stroke="var(--bs-accent-2)" stroke-width="2.2" stroke-linejoin="round"/>' +
        nodesSvg +
      '</svg>';

    var top30Pct = Math.round(((st.podium + st.top30) / total) * 100);
    var bestTxt = st.bestRank < 999 ? "#" + st.bestRank : "LIVE";
    var collapsed = safeGet(COLLAPSE_KEY, "0") === "1";

    var panel = document.createElement("div");
    panel.id = "bs-v5-analytics";
    if (collapsed) panel.classList.add("is-collapsed");
    panel.innerHTML =
      '<div class="bs-an-head">' +
        '<div class="bs-an-title"><span class="bs-an-live-dot"></span>2026 TACTICAL TELEMETRY</div>' +
        '<div class="bs-an-kpis">' +
          '<span>TOTAL: <strong>' + st.total + '</strong></span>' +
          '<span>BEST: <strong>' + bestTxt + '</strong></span>' +
          '<span>TOP-5: <strong>' + st.podium + '</strong></span>' +
          '<span>TOP-30 RATE: <strong>' + top30Pct + '%</strong></span>' +
        '</div>' +
        '<button type="button" class="bs-an-toggle" id="bs-an-tog">' + (collapsed ? 'EXPAND +' : 'COLLAPSE \u2212') + '</button>' +
      '</div>' +
      '<div class="bs-an-body">' +
        '<div class="bs-an-card">' +
          '<div class="bs-an-sub">SQUAD SPLIT <span>CLICK TO FILTER</span></div>' +
          '<div class="bs-donut-wrap">' + donutSvg +
            '<div class="bs-donut-legend">' +
              '<button type="button" class="bs-leg-btn" data-flt="blackstroke"><span><i class="bs-leg-sw" style="background:var(--bs-accent-2);"></i>BLACKSTROKE</span><strong>' + st.bs + '</strong></button>' +
              '<button type="button" class="bs-leg-btn" data-flt="cyphrion"><span><i class="bs-leg-sw" style="background:#38bdf8;"></i>CYPHRION</span><strong>' + st.cyp + '</strong></button>' +
              '<button type="button" class="bs-leg-btn" data-flt="all"><span><i class="bs-leg-sw" style="background:#e2e8f0;"></i>RESET ALL</span><strong>' + st.total + '</strong></button>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="bs-an-card">' +
          '<div class="bs-an-sub">TIER BREAKDOWN <span>FILTER BY TIER</span></div>' +
          '<div class="bs-tier-bars">' +
            tierBarHtml("podium", "PODIUM (TOP 5)", st.podium, total, "") +
            tierBarHtml("top30", "HIGH TIER (6-30)", st.top30, total, "sky") +
            tierBarHtml("contender", "CONTENDER (31-250)", st.contender, total, "amber") +
            tierBarHtml("deployed", "OPS / ENTRY", st.deployed, total, "slate") +
          '</div>' +
        '</div>' +
        '<div class="bs-an-card is-wide">' +
          '<div class="bs-an-sub">PLACEMENT CURVE <span>CLICK NODE FOR DEBRIEF</span></div>' +
          '<div class="bs-spark-wrap">' + sparkSvg +
            '<div class="bs-spark-tip" id="bs-spark-tip">Hover any node to inspect placement &middot; click to open Mission Debrief</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    // SAFE INSERT: always use the anchor's own parentNode to prevent NotFoundError
    var anchor = document.getElementById("bs-ctf-filters");
    if (anchor && anchor.parentNode) {
      anchor.parentNode.insertBefore(panel, anchor);
    } else if (campGrid && campGrid.parentNode) {
      campGrid.parentNode.insertBefore(panel, campGrid);
    }

    setTimeout(function () {
      panel.querySelectorAll(".bs-tier-fill[data-w]").forEach(function (el) {
        el.style.width = el.getAttribute("data-w") + "%";
      });
    }, 120);

    var tog = document.getElementById("bs-an-tog");
    if (tog) {
      tog.addEventListener("click", function () {
        var isCol = panel.classList.toggle("is-collapsed");
        safeSet(COLLAPSE_KEY, isCol ? "1" : "0");
        this.textContent = isCol ? "EXPAND +" : "COLLAPSE \u2212";
        playSfx("lock");
      });
    }

    panel.querySelectorAll("[data-flt]").forEach(function (el) {
      el.addEventListener("click", function () {
        var key = el.getAttribute("data-flt");
        activeTierFilter = null;
        clickPillByKey(key);
        playSfx("ping");
      });
    });

    panel.querySelectorAll(".bs-tier-row[data-tier]").forEach(function (row) {
      row.addEventListener("click", function () {
        var tk = row.getAttribute("data-tier");
        activeTierFilter = (activeTierFilter === tk) ? null : tk;
        if (activeTierFilter) fireToast("FILTER // TIER", "Showing: " + activeTierFilter.toUpperCase() + " (click again to clear)", "", 1800);
        applyCombinedFilters();
        playSfx("ping");
      });
    });

    var tip = document.getElementById("bs-spark-tip");
    panel.querySelectorAll(".bs-spark-node").forEach(function (nd) {
      var idx = parseInt(nd.getAttribute("data-idx"), 10);
      var item = ctfData[idx];
      if (!item) return;
      nd.addEventListener("mouseenter", function () {
        if (tip) tip.textContent = "[" + item.id + "] " + item.title + "  //  " + item.squad.toUpperCase() + "  ->  " + item.rankText;
        playSfx("key");
      });
      nd.addEventListener("mouseleave", function () {
        if (tip) tip.textContent = "Hover any node to inspect placement \u00b7 click to open Mission Debrief";
      });
      nd.addEventListener("click", function () { openCtfDebrief(idx); });
    });
  }

  function tierBarHtml(key, label, val, total, tone) {
    var pct = Math.round((val / Math.max(1, total)) * 100);
    return '<button type="button" class="bs-tier-row" data-tier="' + key + '" data-tone="' + tone + '">' +
             '<div class="bs-tier-meta"><span>' + label + '</span><strong>' + val + ' (' + pct + '%)</strong></div>' +
             '<div class="bs-tier-track"><div class="bs-tier-fill" data-w="' + pct + '"></div></div>' +
           '</button>';
  }

  function clickPillByKey(key) {
    var fBar = document.getElementById("bs-ctf-filters");
    if (!fBar) { activeFilter = key; applyCombinedFilters(); return; }
    var target = Array.from(fBar.querySelectorAll(".bs-flt-pill")).find(function (b) {
      var t = (b.textContent || "").toLowerCase();
      if (key === "all") return t.indexOf("all") === 0;
      if (key === "top30") return t.indexOf("top 30") === 0;
      return t.indexOf(key) !== -1;
    });
    if (target) target.click();
    else { activeFilter = key; applyCombinedFilters(); }
  }

  /* ---------- Search / Sort / View / Compare Controls ---------- */
  function mountCtfControls() {
    if (!campGrid || !campGrid.parentNode || !ctfData.length) return;
    if (document.getElementById("bs-v5-ctf-controls")) return;

    var bar = document.createElement("div");
    bar.id = "bs-v5-ctf-controls";
    bar.innerHTML =
      '<input id="bs-v5-ctf-search" type="search" placeholder="Search CTF, venue, squad, rank..." autocomplete="off" />' +
      '<select id="bs-v5-ctf-sort" aria-label="Sort campaigns">' +
        '<option value="default">Sort: Default</option>' +
        '<option value="rank">Sort: Best Rank</option>' +
        '<option value="squad">Sort: Squad (A-Z)</option>' +
        '<option value="title">Sort: Title (A-Z)</option>' +
      '</select>' +
      '<div class="bs-ctl-group">' +
        '<button type="button" class="bs-ctl-btn is-active" id="bs-view-grid">GRID</button>' +
        '<button type="button" class="bs-ctl-btn" id="bs-view-tl">TIMELINE</button>' +
      '</div>' +
      '<button type="button" class="bs-ctl-btn" id="bs-cmp-mode-btn" title="Select 2 CTFs to compare side-by-side">VS COMPARE</button>' +
      '<span id="bs-v5-ctf-count">' + ctfData.length + ' / ' + ctfData.length + ' SHOWN</span>';
    campGrid.parentNode.insertBefore(bar, campGrid);

    var empty = document.createElement("div");
    empty.id = "bs-v5-empty";
    empty.textContent = "NO MATCHING CAMPAIGNS — Clear search or reset filters.";
    campGrid.parentNode.insertBefore(empty, campGrid.nextSibling);

    var tl = document.createElement("div");
    tl.id = "bs-v5-timeline";
    campGrid.parentNode.insertBefore(tl, empty);

    var srch = document.getElementById("bs-v5-ctf-search");
    srch.addEventListener("input", function () {
      searchQuery = (srch.value || "").trim().toLowerCase();
      applyCombinedFilters();
    });
    document.getElementById("bs-v5-ctf-sort").addEventListener("change", function () {
      sortMode = this.value;
      applySort();
      applyCombinedFilters();
      playSfx("lock");
    });
    document.getElementById("bs-view-grid").addEventListener("click", function () { setViewMode("grid"); });
    document.getElementById("bs-view-tl").addEventListener("click", function () { setViewMode("timeline"); });
    document.getElementById("bs-cmp-mode-btn").addEventListener("click", function () {
      compareMode = !compareMode;
      document.body.classList.toggle("bs-v5-compare-on", compareMode);
      this.classList.toggle("is-active", compareMode);
      if (compareMode) fireToast("COMPARE // ARMED", "Pick any 2 CTF campaigns to compare head-to-head.", "", 2400);
      playSfx("lock");
      updateCompareBar();
    });

    var fBar = document.getElementById("bs-ctf-filters");
    if (fBar) {
      fBar.addEventListener("click", function (e) {
        var btn = e.target.closest(".bs-flt-pill");
        if (!btn) return;
        activeTierFilter = null;
        var t = (btn.textContent || "").toLowerCase();
        if (t.indexOf("blackstroke") !== -1) activeFilter = "blackstroke";
        else if (t.indexOf("cyphrion") !== -1) activeFilter = "cyphrion";
        else if (t.indexOf("top 30") !== -1) activeFilter = "top30";
        else activeFilter = "all";
        setTimeout(applyCombinedFilters, 10);
      });
    }
  }

  function getOrderedData() {
    var copy = ctfData.slice();
    if (sortMode === "rank") copy.sort(function (a, b) { return a.rank - b.rank || a.idx - b.idx; });
    else if (sortMode === "squad") copy.sort(function (a, b) { return a.squad.localeCompare(b.squad) || a.rank - b.rank; });
    else if (sortMode === "title") copy.sort(function (a, b) { return a.title.localeCompare(b.title); });
    else copy.sort(function (a, b) { return a.idx - b.idx; });
    return copy;
  }

  function applySort() {
    if (!campGrid) return;
    getOrderedData().forEach(function (item) {
      if (ctfEls[item.idx]) campGrid.appendChild(ctfEls[item.idx]);
    });
    if (sumCard) campGrid.appendChild(sumCard);
  }

  function isItemVisible(item) {
    var matchSquad = activeFilter === "all" ||
      (activeFilter === "blackstroke" && item.squad === "blackstroke") ||
      (activeFilter === "cyphrion" && item.squad === "cyphrion") ||
      (activeFilter === "top30" && item.rank <= 30);
    var matchTier = !activeTierFilter || item.bucket === activeTierFilter;
    var matchSearch = !searchQuery || item.searchBlob.indexOf(searchQuery) !== -1;
    return matchSquad && matchTier && matchSearch;
  }

  function applyCombinedFilters() {
    var shown = 0;
    getOrderedData().forEach(function (item) {
      var vis = isItemVisible(item);
      if (vis) shown++;
      var el = ctfEls[item.idx];
      if (el) {
        el.classList.toggle("bs-v5-search-hide", !vis);
        if (vis) {
          el.classList.remove("bs-card-hidden");
          el.classList.add("is-in");
        }
      }
    });
    if (sumCard) {
      var showSum = activeFilter === "all" && !activeTierFilter && !searchQuery && viewMode === "grid";
      sumCard.classList.toggle("bs-v5-search-hide", !showSum);
    }
    var cnt = document.getElementById("bs-v5-ctf-count");
    if (cnt) cnt.textContent = shown + " / " + ctfData.length + " SHOWN";
    var empty = document.getElementById("bs-v5-empty");
    if (empty) empty.classList.toggle("is-on", shown === 0);
    if (viewMode === "timeline") renderTimeline();
  }

  function setViewMode(mode) {
    viewMode = mode;
    document.getElementById("bs-view-grid").classList.toggle("is-active", mode === "grid");
    document.getElementById("bs-view-tl").classList.toggle("is-active", mode === "timeline");
    if (campGrid) campGrid.classList.toggle("bs-v5-grid-off", mode === "timeline");
    var tl = document.getElementById("bs-v5-timeline");
    if (tl) tl.classList.toggle("is-on", mode === "timeline");
    if (mode === "timeline") renderTimeline();
    playSfx("lock");
  }

  function renderTimeline() {
    var tl = document.getElementById("bs-v5-timeline");
    if (!tl) return;
    tl.innerHTML = "";
    getOrderedData().forEach(function (item) {
      if (!isItemVisible(item)) return;
      var row = document.createElement("div");
      row.className = "bs-tl-row" + (selectedCmp.indexOf(item.idx) !== -1 ? " is-cmp-sel" : "");
      row.setAttribute("data-squad", item.squad);
      row.setAttribute("data-idx", String(item.idx));
      row.innerHTML =
        '<div>' +
          '<div class="bs-tl-id">' + escHtml(item.id) + ' // ' + escHtml(item.tierLbl) + '</div>' +
          '<div class="bs-tl-title">' + escHtml(item.title) + '</div>' +
          '<div class="bs-tl-venue">' + escHtml(item.venue) + '</div>' +
        '</div>' +
        '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
          '<span class="bs-squad-tag" data-bs-squad="' + escHtml(item.squad) + '">' + escHtml(item.squad.toUpperCase()) + '</span>' +
          '<span class="bs-rank-pill" data-bs-rank-tier="' + (item.rank <= 5 ? "podium" : (item.rank <= 30 ? "top" : "ops")) + '" style="margin-top:0!important;">' + escHtml(item.rankText) + '</span>' +
        '</div>' +
        '<div class="bs-tl-acts">' +
          '<button type="button" class="bs-tl-cmp-btn" data-cmp="' + item.idx + '">' + (selectedCmp.indexOf(item.idx) !== -1 ? "PICKED \u2713" : "VS") + '</button>' +
        '</div>';
      row.addEventListener("click", function (e) {
        var cb = e.target.closest("[data-cmp]");
        if (cb) { e.stopPropagation(); toggleCompareIdx(item.idx); return; }
        if (compareMode) { toggleCompareIdx(item.idx); return; }
        openCtfDebrief(item.idx);
      });
      tl.appendChild(row);
    });
  }

  /* ---------- Compare Mode Selection & Bar ---------- */
  function mountCompareBar() {
    if (document.getElementById("bs-v5-compare-bar")) return;
    var bar = document.createElement("div");
    bar.id = "bs-v5-compare-bar";
    bar.innerHTML =
      '<span id="bs-cmp-lbl">0 / 2 SELECTED</span>' +
      '<button type="button" class="bs-cmp-go" id="bs-cmp-open" disabled>COMPARE VS</button>' +
      '<button type="button" class="bs-cmp-clr" id="bs-cmp-clear">CLEAR</button>';
    document.body.appendChild(bar);
    document.getElementById("bs-cmp-open").addEventListener("click", openCompareModal);
    document.getElementById("bs-cmp-clear").addEventListener("click", function () {
      selectedCmp = [];
      syncCmpSelections();
    });
  }

  function toggleCompareIdx(idx) {
    var pos = selectedCmp.indexOf(idx);
    if (pos !== -1) selectedCmp.splice(pos, 1);
    else {
      if (selectedCmp.length >= 2) selectedCmp.shift();
      selectedCmp.push(idx);
    }
    playSfx("ping");
    syncCmpSelections();
  }

  function syncCmpSelections() {
    ctfEls.forEach(function (card, i) {
      var on = selectedCmp.indexOf(i) !== -1;
      card.classList.toggle("is-cmp-sel", on);
      var chip = card.querySelector(".bs-v5-cmp-pick");
      if (chip) chip.textContent = on ? "VS \u2713" : "VS";
    });
    if (viewMode === "timeline") renderTimeline();
    updateCompareBar();
  }

  function updateCompareBar() {
    var bar = document.getElementById("bs-v5-compare-bar");
    if (!bar) return;
    bar.classList.toggle("is-vis", selectedCmp.length > 0 || compareMode);
    var lbl = document.getElementById("bs-cmp-lbl");
    var go = document.getElementById("bs-cmp-open");
    if (lbl) {
      if (selectedCmp.length === 2 && ctfData[selectedCmp[0]] && ctfData[selectedCmp[1]]) {
        lbl.textContent = ctfData[selectedCmp[0]].id + " vs " + ctfData[selectedCmp[1]].id + " READY";
      } else {
        lbl.textContent = selectedCmp.length + " / 2 SELECTED";
      }
    }
    if (go) go.disabled = selectedCmp.length !== 2;
  }

  /* ---------- Tabbed Dossier / Debrief / Compare Modal ---------- */
  function ensureModal() {
    var bg = document.getElementById("bs-v5-dossier-bg");
    if (bg) return bg;
    bg = document.createElement("div");
    bg.id = "bs-v5-dossier-bg";
    bg.innerHTML = '<div class="bs-v5-mod-box" id="bs-v5-mod-box" role="dialog" aria-modal="true"></div>';
    document.body.appendChild(bg);
    bg.addEventListener("click", function (e) { if (e.target === bg) closeModal(); });
    return bg;
  }
  function closeModal() {
    var bg = document.getElementById("bs-v5-dossier-bg");
    if (bg) bg.classList.remove("is-open");
    modalCtx = null;
    playSfx("key");
  }

  function buildRadarSvg(axes) {
    var cx = 140, cy = 115, R = 68;
    function pt(i, frac) {
      var ang = ((i * 60) - 90) * (Math.PI / 180);
      return [cx + Math.cos(ang) * R * frac, cy + Math.sin(ang) * R * frac];
    }
    var rings = [0.25, 0.5, 0.75, 1].map(function (f) {
      var s = axes.map(function (_, i) { var p = pt(i, f); return p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" ");
      return '<polygon points="' + s + '" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="1"/>';
    }).join("");
    var spokes = axes.map(function (_, i) {
      var p = pt(i, 1);
      return '<line x1="' + cx + '" y1="' + cy + '" x2="' + p[0].toFixed(1) + '" y2="' + p[1].toFixed(1) + '" stroke="rgba(255,255,255,0.11)" stroke-width="1"/>';
    }).join("");
    var dataPts = axes.map(function (a, i) {
      var p = pt(i, a.v / 100);
      return p[0].toFixed(1) + "," + p[1].toFixed(1);
    }).join(" ");
    var dots = axes.map(function (a, i) {
      var p = pt(i, a.v / 100);
      return '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="3.5" fill="var(--bs-accent-3)"><title>' + escHtml(a.label + ": " + a.v) + '</title></circle>';
    }).join("");
    var lbls = axes.map(function (a, i) {
      var p = pt(i, 1.32);
      var anchor = Math.abs(p[0] - cx) < 12 ? "middle" : (p[0] > cx ? "start" : "end");
      return '<text x="' + p[0].toFixed(1) + '" y="' + (p[1] + 3).toFixed(1) + '" text-anchor="' + anchor + '" fill="var(--bs-accent-2)" font-family="var(--bs-font-mono)" font-size="8.2" font-weight="800">' + escHtml(a.key) + '</text>';
    }).join("");
    return '<svg class="bs-radar-svg" viewBox="0 0 280 230" aria-label="Role Matrix">' +
      rings + spokes +
      '<polygon class="bs-radar-poly" points="' + dataPts + '"/>' +
      dots + lbls +
    '</svg>';
  }

  function openOperatorDossier(idx, startTab) {
    if (!rosterData.length) parseRosterCards();
    if (!rosterData.length) { fireToast("DOSSIER", "Visit index.html once to index operators.", "", 2200); return; }
    var safeIdx = ((idx % rosterData.length) + rosterData.length) % rosterData.length;
    var op = rosterData[safeIdx];
    modalCtx = { type: "op", idx: safeIdx };

    var bg = ensureModal();
    var box = document.getElementById("bs-v5-mod-box");
    box.classList.remove("is-wide");

    var axes = buildRoleMatrix(op.role, safeIdx);
    var rbHtml = axes.map(function (a) {
      return '<div class="bs-rb-row"><div class="bs-rb-lbl"><span>' + escHtml(a.label) + '</span><strong>' + a.v + '</strong></div>' +
             '<div class="bs-rb-trk"><div class="bs-rb-fill" style="width:' + a.v + '%;"></div></div></div>';
    }).join("");

    var opsHtml = ctfData.length
      ? ctfData.map(function (c) {
          return '<div class="bs-ops-item" data-jump-ctf="' + c.idx + '">' +
                   '<div><div class="bs-ops-item-t">' + escHtml(c.title) + '</div><div class="bs-ops-item-s">' + escHtml(c.id + " // " + c.squad.toUpperCase() + " // " + c.venue) + '</div></div>' +
                   '<span class="bs-rank-pill" data-bs-rank-tier="' + (c.rank <= 5 ? "podium" : (c.rank <= 30 ? "top" : "ops")) + '" style="margin-top:0!important;">' + escHtml(c.rankText) + '</span>' +
                 '</div>';
        }).join("")
      : '<div style="font-family:var(--bs-font-mono);font-size:0.74rem;color:var(--bs-muted);padding:12px;">No CTF log cached yet. Visit index.html to sync.</div>';

    box.innerHTML =
      '<div class="bs-v5-mod-hdr">' +
        '<span>OPERATOR DOSSIER // ' + escHtml(op.id) + '</span>' +
        '<div class="bs-v5-mod-nav">' +
          '<button type="button" class="bs-v5-mod-btn" id="bs-m-prev" title="Previous operator">&larr;</button>' +
          '<button type="button" class="bs-v5-mod-btn" id="bs-m-next" title="Next operator">&rarr;</button>' +
          '<button type="button" class="bs-v5-mod-btn" id="bs-m-close">ESC</button>' +
        '</div>' +
      '</div>' +
      '<div class="bs-v5-tabs">' +
        '<button type="button" class="bs-v5-tab" data-tab="profile">DOSSIER</button>' +
        '<button type="button" class="bs-v5-tab" data-tab="radar">ROLE MATRIX</button>' +
        '<button type="button" class="bs-v5-tab" data-tab="ops">OPS LOG (' + ctfData.length + ')</button>' +
      '</div>' +
      '<div class="bs-v5-mod-body">' +
        '<div class="bs-v5-mod-pane" data-pane="profile">' +
          (op.img ? '<div class="bs-op-ring" style="width:128px;height:128px;"><span class="bs-op-ticks"></span><img src="' + escHtml(op.img) + '" alt="' + escHtml(op.name) + '" style="width:116px;height:116px;"/><span class="bs-op-vig"></span></div>' : '') +
          '<div class="bs-dos-title">' + escHtml(op.name) + '</div>' +
          '<div class="bs-dos-sub">' + escHtml(op.role) + '</div>' +
          '<p class="bs-dos-desc">' + escHtml(op.desc) + '</p>' +
          '<div class="bs-dos-actions">' +
            (op.handle ? '<button type="button" class="bs-dos-btn" id="bs-op-cp-h">COPY HANDLE: ' + escHtml(op.handle) + '</button>' : '') +
            '<button type="button" class="bs-dos-btn" id="bs-op-cp-card">COPY CARD INTEL</button>' +
          '</div>' +
          '<div class="bs-dos-barcode" aria-hidden="true"></div>' +
        '</div>' +
        '<div class="bs-v5-mod-pane" data-pane="radar">' +
          '<div class="bs-radar-grid">' + buildRadarSvg(axes) + '<div class="bs-radar-bars">' + rbHtml +
            '<div style="font-size:0.58rem;color:var(--bs-muted);margin-top:4px;letter-spacing:0.08em;">VISUAL PROFILE DERIVED FROM SQUAD ROLE</div>' +
          '</div></div>' +
        '</div>' +
        '<div class="bs-v5-mod-pane" data-pane="ops">' +
          '<div class="bs-ops-list">' + opsHtml + '</div>' +
        '</div>' +
      '</div>';

    var activeTab = startTab || "profile";
    function switchTab(t) {
      box.querySelectorAll(".bs-v5-tab").forEach(function (b) { b.classList.toggle("is-active", b.getAttribute("data-tab") === t); });
      box.querySelectorAll(".bs-v5-mod-pane").forEach(function (p) { p.classList.toggle("is-active", p.getAttribute("data-pane") === t); });
      playSfx("key");
    }
    box.querySelectorAll(".bs-v5-tab").forEach(function (b) {
      b.addEventListener("click", function () { switchTab(b.getAttribute("data-tab")); });
    });
    switchTab(activeTab);

    document.getElementById("bs-m-prev").addEventListener("click", function () { openOperatorDossier(safeIdx - 1, activeTab); });
    document.getElementById("bs-m-next").addEventListener("click", function () { openOperatorDossier(safeIdx + 1, activeTab); });
    document.getElementById("bs-m-close").addEventListener("click", closeModal);

    var cpH = document.getElementById("bs-op-cp-h");
    if (cpH) cpH.addEventListener("click", function () { copyText(op.handle, "Handle copied: " + op.handle); });
    document.getElementById("bs-op-cp-card").addEventListener("click", function () {
      copyText(op.id + " | " + op.name + " — " + op.role + "\n" + op.desc, "Operator card copied.");
    });
    box.querySelectorAll("[data-jump-ctf]").forEach(function (el) {
      el.addEventListener("click", function () { openCtfDebrief(parseInt(el.getAttribute("data-jump-ctf"), 10)); });
    });

    bg.classList.add("is-open");
    playSfx("lock");
  }

  function openCtfDebrief(idx) {
    if (!ctfData.length) parseCtfCards();
    if (!ctfData.length) { fireToast("DEBRIEF", "Visit index.html once to index CTFs.", "", 2200); return; }
    var safeIdx = ((idx % ctfData.length) + ctfData.length) % ctfData.length;
    var c = ctfData[safeIdx];
    modalCtx = { type: "ctf", idx: safeIdx };

    var bg = ensureModal();
    var box = document.getElementById("bs-v5-mod-box");
    box.classList.remove("is-wide");

    var segs = "";
    for (var i = 0; i < 8; i++) segs += '<span class="bs-v4-heat-seg' + (i < c.lit ? ' is-lit' : '') + '"></span>';
    var picked = selectedCmp.indexOf(safeIdx) !== -1;

    box.innerHTML =
      '<div class="bs-v5-mod-hdr">' +
        '<span>MISSION DEBRIEF // ' + escHtml(c.id) + '</span>' +
        '<div class="bs-v5-mod-nav">' +
          '<button type="button" class="bs-v5-mod-btn" id="bs-m-prev" title="Previous mission">&larr;</button>' +
          '<button type="button" class="bs-v5-mod-btn" id="bs-m-next" title="Next mission">&rarr;</button>' +
          '<button type="button" class="bs-v5-mod-btn" id="bs-m-close">ESC</button>' +
        '</div>' +
      '</div>' +
      '<div class="bs-v5-mod-body">' +
        '<div class="bs-squad-tag" data-bs-squad="' + escHtml(c.squad) + '" style="display:inline-block;margin-bottom:8px;">' + escHtml(c.squad.toUpperCase()) + '</div>' +
        '<div class="bs-dos-title" style="margin-top:4px;">' + escHtml(c.title) + '</div>' +
        '<div class="bs-dos-sub">' + escHtml(c.rankText) + '</div>' +
        '<p class="bs-dos-desc">' + escHtml(c.venue) + '</p>' +
        '<div style="display:inline-flex;align-items:center;gap:10px;margin-bottom:18px;"><div class="bs-v4-heat-segs">' + segs + '</div><span class="bs-v4-heat-lbl">' + escHtml(c.tierLbl) + '</span></div>' +
        '<div class="bs-dos-actions">' +
          '<button type="button" class="bs-v5-mod-btn is-sky" id="bs-ctf-cmp-pin">' + (picked ? "PINNED FOR COMPARE \u2713" : "+ PIN TO COMPARE") + '</button>' +
          '<button type="button" class="bs-dos-btn" id="bs-ctf-cp-md">COPY SUMMARY</button>' +
        '</div>' +
        '<div class="bs-dos-barcode" aria-hidden="true"></div>' +
      '</div>';

    document.getElementById("bs-m-prev").addEventListener("click", function () { openCtfDebrief(safeIdx - 1); });
    document.getElementById("bs-m-next").addEventListener("click", function () { openCtfDebrief(safeIdx + 1); });
    document.getElementById("bs-m-close").addEventListener("click", closeModal);
    document.getElementById("bs-ctf-cmp-pin").addEventListener("click", function () {
      toggleCompareIdx(safeIdx);
      this.textContent = selectedCmp.indexOf(safeIdx) !== -1 ? "PINNED FOR COMPARE \u2713" : "+ PIN TO COMPARE";
    });
    document.getElementById("bs-ctf-cp-md").addEventListener("click", function () {
      copyText("**" + c.title + "** (" + c.squad.toUpperCase() + ") — " + c.rankText + "\n" + c.venue, "Mission summary copied.");
    });

    bg.classList.add("is-open");
    playSfx("lock");
  }

  function openCompareModal(idxA, idxB) {
    if (!ctfData.length) parseCtfCards();
    var aIdx = typeof idxA === "number" ? idxA : selectedCmp[0];
    var bIdx = typeof idxB === "number" ? idxB : selectedCmp[1];
    var a = ctfData[aIdx];
    var b = ctfData[bIdx];
    if (!a || !b) { fireToast("COMPARE", "Pick 2 campaigns first using the VS buttons.", "", 2200); return; }
    modalCtx = { type: "cmp" };

    var bg = ensureModal();
    var box = document.getElementById("bs-v5-mod-box");
    box.classList.add("is-wide");

    var aWin = a.rank < b.rank;
    var bWin = b.rank < a.rank;
    var delta = (a.rank < 999 && b.rank < 999)
      ? (aWin ? a.title + " placed " + (b.rank - a.rank) + " spots higher." : (bWin ? b.title + " placed " + (a.rank - b.rank) + " spots higher." : "Exact rank tie."))
      : "Squad-level comparison (numeric rank unavailable for one or both events).";

    function colHtml(item, win) {
      var segs = "";
      for (var i = 0; i < 8; i++) segs += '<span class="bs-v4-heat-seg' + (i < item.lit ? ' is-lit' : '') + '"></span>';
      return '<div class="bs-cmp-col' + (win ? ' is-win' : '') + '">' +
               (win ? '<span class="bs-cmp-win-tag">HIGHER PLACEMENT</span><br/>' : '') +
               '<span class="bs-squad-tag" data-bs-squad="' + escHtml(item.squad) + '">' + escHtml(item.squad.toUpperCase()) + '</span>' +
               '<div class="bs-dos-title" style="font-size:1.14rem;margin-top:10px;">' + escHtml(item.title) + '</div>' +
               '<div class="bs-cmp-stat">PLACEMENT<strong>' + escHtml(item.rankText) + '</strong></div>' +
               '<div class="bs-cmp-stat">TIER<strong>' + escHtml(item.tierLbl.replace("TIER // ", "")) + '</strong></div>' +
               '<div class="bs-cmp-stat">VENUE / INFO<strong>' + escHtml(item.venue) + '</strong></div>' +
               '<div style="display:inline-flex;gap:3px;margin:6px 0 10px;">' + segs + '</div><br/>' +
               '<button type="button" class="bs-v5-mod-btn" data-open-debrief="' + item.idx + '">OPEN DEBRIEF</button>' +
             '</div>';
    }

    box.innerHTML =
      '<div class="bs-v5-mod-hdr"><span>HEAD-TO-HEAD // ' + escHtml(a.id) + ' VS ' + escHtml(b.id) + '</span>' +
        '<button type="button" class="bs-v5-mod-btn" id="bs-m-close">ESC</button></div>' +
      '<div class="bs-v5-mod-body">' +
        '<div class="bs-cmp-grid">' + colHtml(a, aWin) + '<div class="bs-cmp-vs">VS</div>' + colHtml(b, bWin) + '</div>' +
        '<div class="bs-cmp-summary">' + escHtml(delta) + '</div>' +
      '</div>';

    document.getElementById("bs-m-close").addEventListener("click", closeModal);
    box.querySelectorAll("[data-open-debrief]").forEach(function (el) {
      el.addEventListener("click", function () { openCtfDebrief(parseInt(el.getAttribute("data-open-debrief"), 10)); });
    });

    bg.classList.add("is-open");
    playSfx("pulse");
  }

  function bindCardInterceptors() {
    if (document.documentElement.getAttribute("data-bs-p3-bound")) return;
    document.documentElement.setAttribute("data-bs-p3-bound", "1");

    document.addEventListener("click", function (e) {
      if (!e.target || !e.target.closest) return;
      if (e.target.closest("a, button, .bs-v5-cmp-pick")) return;

      var opCard = e.target.closest(".bs-v4-roster");
      if (opCard) {
        if (!rosterEls.length) parseRosterCards();
        var oIdx = rosterEls.indexOf(opCard);
        if (oIdx >= 0) {
          e.stopPropagation();
          e.preventDefault();
          openOperatorDossier(oIdx, "profile");
        }
        return;
      }

      var cCard = e.target.closest(".bs-v4-ctf");
      if (cCard && cCard.getAttribute("data-bs-generated") !== "1") {
        var cIdx = parseInt(cCard.getAttribute("data-bs-p3-idx") || "-1", 10);
        if (cIdx >= 0) {
          e.stopPropagation();
          e.preventDefault();
          if (compareMode) toggleCompareIdx(cIdx);
          else openCtfDebrief(cIdx);
        }
      }
    }, true);

    document.addEventListener("keydown", function (e) {
      var bg = document.getElementById("bs-v5-dossier-bg");
      if (!bg || !bg.classList.contains("is-open")) return;
      if (e.key === "Escape") { e.stopPropagation(); closeModal(); }
      else if (e.key === "ArrowLeft" && modalCtx) {
        if (modalCtx.type === "op") openOperatorDossier(modalCtx.idx - 1);
        else if (modalCtx.type === "ctf") openCtfDebrief(modalCtx.idx - 1);
      } else if (e.key === "ArrowRight" && modalCtx) {
        if (modalCtx.type === "op") openOperatorDossier(modalCtx.idx + 1);
        else if (modalCtx.type === "ctf") openCtfDebrief(modalCtx.idx + 1);
      }
    });
  }

  /* ---------- Terminal Registration (With Retry) ---------- */
  var termRetries = 0;
  function registerTerminalCommands() {
    var b = bus();
    if (!b || !b.term || typeof b.term.registerCmd !== "function") {
      if (termRetries < 25) {
        termRetries++;
        setTimeout(registerTerminalCommands, 150);
      }
      return;
    }

    b.term.registerCmd("stats", "Show live 2026 CTF analytics summary", function () {
      if (!ctfData.length) parseCtfCards();
      if (!ctfData.length) { b.term.print("No CTF cache yet. Visit index.html to sync.", "t-warn"); return; }
      var st = computeStats(ctfData);
      var pct = Math.round(((st.podium + st.top30) / Math.max(1, st.total)) * 100);
      b.term.print("=== 2026 CTF TELEMETRY SUMMARY ===", "t-hi");
      b.term.print("  Total Campaigns : " + st.total + "  (Best: " + (st.bestRank < 999 ? "#" + st.bestRank : "LIVE") + ")", "t-accent");
      b.term.print("  Squad Split     : BLACKSTROKE " + st.bs + " | CYPHRION " + st.cyp + (st.oth ? " | OTHER " + st.oth : ""), "t-info");
      b.term.print("  Tier Breakdown  : Podium " + st.podium + " | Top-30 " + st.top30 + " | Contender " + st.contender + " | Ops " + st.deployed, "t-ok");
      b.term.print("  Top-30 Rate     : " + pct + "%", "t-hi");
    });

    b.term.registerCmd("dossier", "Open operator dossier modal (dossier [name|op-01])", function (args) {
      if (!rosterData.length) parseRosterCards();
      if (!rosterData.length) { b.term.print("No roster cached yet. Visit index.html.", "t-warn"); return; }
      var q = (args.join(" ") || "").toLowerCase();
      var idx = 0;
      if (q) {
        var found = rosterData.findIndex(function (r) {
          return r.id.toLowerCase() === q || r.name.toLowerCase().indexOf(q) !== -1 || r.handle.toLowerCase().indexOf(q) !== -1;
        });
        if (found >= 0) idx = found;
        else { b.term.print("No operator matched '" + q + "'. Try 'roster'.", "t-err"); return; }
      }
      b.term.close();
      openOperatorDossier(idx, "profile");
    });

    b.term.registerCmd("compare", "Compare 2 CTFs side-by-side (compare [ops-01] [ops-02])", function (args) {
      if (!ctfData.length) parseCtfCards();
      if (ctfData.length < 2) { b.term.print("Need at least 2 cached CTFs. Visit index.html.", "t-warn"); return; }
      function findIdx(tok, fb) {
        if (!tok) return fb;
        var q = tok.toLowerCase();
        var i = ctfData.findIndex(function (c) { return c.id.toLowerCase() === q || c.title.toLowerCase().indexOf(q) !== -1 || c.num === q; });
        return i >= 0 ? i : fb;
      }
      var i1 = findIdx(args[0], 0);
      var i2 = findIdx(args[1], i1 === 0 ? 1 : 0);
      b.term.close();
      openCompareModal(i1, i2);
    });
  }

  function registerApi() {
    window.BS5 = window.BS5 || { modules: {} };
    window.BS5.modules = window.BS5.modules || {};
    window.BS5.modules.p3 = true;
    window.BS5.intel = {
      openOperator: openOperatorDossier,
      openDebrief: openCtfDebrief,
      openCompare: openCompareModal,
      getRoster: function () { return rosterData.slice(); },
      getCtfs: function () { return ctfData.slice(); }
    };
  }

  var retries = 0;
  function bootIndex() {
    runSafe("parseRosterCards", parseRosterCards);
    runSafe("parseCtfCards", parseCtfCards);

    if (isIndexLike() && !ctfEls.length && retries < 6) {
      retries++;
      setTimeout(bootIndex, 220);
      return;
    }
    if (ctfEls.length) {
      runSafe("mountAnalyticsPanel", mountAnalyticsPanel);
      runSafe("mountCtfControls", mountCtfControls);
      runSafe("mountCompareBar", mountCompareBar);
    }
    if (ctfEls.length || rosterEls.length) {
      runSafe("bindCardInterceptors", bindCardInterceptors);
    }
    runSafe("registerTerminalCommands", registerTerminalCommands);
    runSafe("registerApi", registerApi);

    setTimeout(function () {
      if (bootErrs.length) {
        fireToast("PHASE 3 // PARTIAL", bootErrs[0], "warn", 4500);
      } else {
        fireToast("PHASE 3 // ONLINE", "SVG Analytics, Tabbed Dossiers & VS Compare ready.", "", 2800);
      }
    }, 2350);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { setTimeout(bootIndex, 80); });
  } else {
    setTimeout(bootIndex, 80);
  }
})();