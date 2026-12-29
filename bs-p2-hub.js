/* BLACK STROKE v5 - Phase 2: Unified XP, Backup/Import, Reset Guard, Bridges, Filters & Ranks */
(function () {
  "use strict";

  var SYNC_KEY = "bs_unified_xp_v1";
  var PROFILE_KEY = "bs_profile_name_v1";
  var RANGE_KEY = "bs_cyber_range_v1";
  var COMPILER_HANDOFF_KEY = "bs_compiler_handoff_v1";
  var TOOLS_HANDOFF_KEY = "bs_tools_handoff_v1";

  var activeFilter = "ALL";
  var activeSearch = "";
  var xpTimer = null;
  var domTimer = null;
  var obs = null;

  function lsGet(k) {
    try { return window.localStorage.getItem(k); } catch (e) { return null; }
  }
  function lsSet(k, v) {
    try { window.localStorage.setItem(k, v); } catch (e) {}
  }
  function lsDel(k) {
    try { window.localStorage.removeItem(k); } catch (e) {}
  }
  function safeJson(s, fb) {
    if (!s) return fb;
    try { return JSON.parse(s); } catch (e) { return fb; }
  }
  function escHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }
  function encodeB64(str) {
    try { return btoa(unescape(encodeURIComponent(String(str)))); } catch (e) { return ""; }
  }
  function decodeB64(b64) {
    try { return decodeURIComponent(escape(atob(String(b64)))); } catch (e) { return ""; }
  }
  function fnvHash(str) {
    var h = 2166136261;
    var s = String(str);
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul ? Math.imul(h, 16777619) : ((h * 16777619) >>> 0);
    }
    return ("00000000" + (h >>> 0).toString(16).toUpperCase()).slice(-8);
  }
  function todayIso() {
    var d = new Date();
    var m = ("0" + (d.getMonth() + 1)).slice(-2);
    var day = ("0" + d.getDate()).slice(-2);
    return d.getFullYear() + "-" + m + "-" + day;
  }
  function getProfile() {
    var p = lsGet(PROFILE_KEY);
    return (p && p.trim()) ? p.trim().slice(0, 40) : "AMRajput";
  }
  function isLabsPage() {
    return Boolean(
      document.getElementById("bs-labs-root") ||
      document.getElementById("bs-range-hub") ||
      document.getElementById("bs-range-view") ||
      /(?:^|[\\/])labs\.html$/i.test(location.pathname || "")
    );
  }
  function isCompilerPage() {
    return /(?:^|[\\/])compiler\.html$/i.test(location.pathname || "") || /live compiler/i.test(document.title || "");
  }
  function isToolsPage() {
    return /(?:^|[\\/])tools\.html$/i.test(location.pathname || "");
  }

  /* ---------- Styles ---------- */
  function injectStyles() {
    if (document.getElementById("bs-p2-style")) return;
    var st = document.createElement("style");
    st.id = "bs-p2-style";
    st.textContent =
      "[data-bs-p2]{box-sizing:border-box;font-family:Consolas,'JetBrains Mono',ui-monospace,monospace;}" +
      "#bs-p2-hubbar{margin:0 0 14px 0;padding:12px 14px;border:1px solid rgba(0,255,156,.28);border-radius:10px;background:linear-gradient(135deg,rgba(10,18,24,.94),rgba(13,26,34,.92));color:#d8f5ea;display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between;box-shadow:0 8px 24px rgba(0,0,0,.32);}" +
      ".bs-p2-xpbox{display:flex;flex-direction:column;gap:6px;min-width:250px;flex:1 1 300px;}" +
      ".bs-p2-xptop{display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-size:12px;letter-spacing:.06em;}" +
      ".bs-p2-lvl{padding:2px 8px;border-radius:999px;background:rgba(0,255,156,.16);border:1px solid rgba(0,255,156,.5);color:#00ff9c;font-weight:700;}" +
      ".bs-p2-total{font-size:14px;font-weight:700;color:#ffffff;}" +
      ".bs-p2-rankpill{padding:2px 8px;border-radius:999px;font-size:10px;font-weight:700;letter-spacing:.09em;border:1px solid rgba(255,255,255,.22);}" +
      ".bs-p2-rankpill.rc{color:#94a3b8;background:rgba(148,163,184,.12);border-color:rgba(148,163,184,.35);}" +
      ".bs-p2-rankpill.tr{color:#38bdf8;background:rgba(56,189,248,.12);border-color:rgba(56,189,248,.4);}" +
      ".bs-p2-rankpill.an{color:#22d3ee;background:rgba(34,211,238,.12);border-color:rgba(34,211,238,.45);}" +
      ".bs-p2-rankpill.op{color:#a78bfa;background:rgba(167,139,250,.14);border-color:rgba(167,139,250,.48);}" +
      ".bs-p2-rankpill.lead{color:#fbbf24;background:rgba(251,191,36,.15);border-color:rgba(251,191,36,.58);}" +
      ".bs-p2-bar{width:100%;max-width:380px;height:6px;border-radius:999px;background:rgba(255,255,255,.09);overflow:hidden;}" +
      ".bs-p2-bar>i{display:block;height:100%;background:linear-gradient(90deg,#00ff9c,#22d3ee);transition:width .25s ease;}" +
      ".bs-p2-xpmeta{font-size:11px;color:#8bb0a8;display:flex;flex-wrap:wrap;gap:10px;}" +
      ".bs-p2-actions{display:flex;flex-wrap:wrap;gap:7px;align-items:center;}" +
      ".bs-p2-btn{appearance:none;cursor:pointer;padding:6px 10px;border-radius:7px;border:1px solid rgba(34,211,238,.38);background:rgba(15,31,40,.92);color:#cceff8;font-size:11px;font-weight:600;letter-spacing:.04em;font-family:inherit;transition:background .15s,border-color .15s,transform .1s;}" +
      ".bs-p2-btn:hover{background:rgba(34,211,238,.16);border-color:#22d3ee;}" +
      ".bs-p2-btn:disabled{opacity:.42;cursor:not-allowed;}" +
      ".bs-p2-btn.em{border-color:rgba(0,255,156,.48);color:#9fffd9;}" +
      ".bs-p2-btn.em:hover{background:rgba(0,255,156,.16);border-color:#00ff9c;}" +
      ".bs-p2-btn.gd{border-color:rgba(251,191,36,.5);color:#fde68a;}" +
      ".bs-p2-btn.gd:hover{background:rgba(251,191,36,.15);border-color:#fbbf24;}" +
      ".bs-p2-btn.dg{border-color:rgba(239,68,68,.48);color:#fca5a5;}" +
      ".bs-p2-btn.dg:hover{background:rgba(239,68,68,.18);border-color:#ef4444;}" +
      "#bs-p2-filterbar{margin:0 0 12px 0;padding:10px 12px;border:1px solid rgba(255,255,255,.12);border-radius:10px;background:rgba(8,14,20,.82);display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;}" +
      ".bs-p2-chips{display:flex;flex-wrap:wrap;gap:6px;align-items:center;}" +
      ".bs-p2-chip{appearance:none;cursor:pointer;padding:4px 9px;border-radius:999px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.04);color:#9db5c2;font-size:10px;font-weight:700;letter-spacing:.08em;font-family:inherit;}" +
      ".bs-p2-chip.active{border-color:#00ff9c;background:rgba(0,255,156,.16);color:#00ff9c;}" +
      ".bs-p2-searchwrap{display:flex;align-items:center;gap:8px;flex:1 1 200px;justify-content:flex-end;}" +
      "#bs-p2-search{min-width:160px;max-width:260px;width:100%;padding:5px 9px;border-radius:7px;border:1px solid rgba(255,255,255,.16);background:#070c11;color:#e6f6f2;font-size:11px;font-family:inherit;outline:none;}" +
      "#bs-p2-search:focus{border-color:#22d3ee;}" +
      "#bs-p2-fcount{font-size:11px;color:#7fa1ad;white-space:nowrap;}" +
      "#bs-p2-empty{margin:10px 0;padding:16px;border:1px dashed rgba(255,255,255,.22);border-radius:10px;text-align:center;color:#9db5c2;font-size:12px;}" +
      ".bs-p2-rank-row{margin-top:8px;padding-top:7px;border-top:1px solid rgba(255,255,255,.08);display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;}" +
      ".bs-p2-bridge-bar{display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end;margin:6px 0 3px 0;}" +
      ".bs-p2-handoff{margin:10px 14px;padding:9px 12px;border-radius:8px;border:1px solid rgba(0,255,156,.45);background:rgba(8,24,22,.94);color:#d7ffef;display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;font-size:12px;position:relative;z-index:20;}" +
      "#bs-p2-minipill{position:fixed;left:12px;bottom:12px;z-index:9900;padding:5px 10px;border-radius:999px;border:1px solid rgba(0,255,156,.36);background:rgba(9,16,22,.9);color:#b9f8e1;font-size:10px;letter-spacing:.06em;cursor:pointer;box-shadow:0 4px 16px rgba(0,0,0,.45);}" +
      "#bs-p2-minipill:hover{border-color:#00ff9c;background:rgba(12,28,32,.96);}" +
      "#bs-p2-drawer{position:fixed;left:12px;bottom:44px;z-index:9901;width:300px;max-width:calc(100vw - 24px);padding:12px;border-radius:10px;border:1px solid rgba(34,211,238,.42);background:rgba(8,14,20,.96);color:#d8f5ea;box-shadow:0 12px 34px rgba(0,0,0,.62);font-size:11px;display:none;flex-direction:column;gap:8px;}" +
      "#bs-p2-modal-bg{position:fixed;inset:0;z-index:10050;background:rgba(2,6,10,.82);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:16px;}" +
      ".bs-p2-modal{width:100%;max-width:520px;max-height:92vh;overflow:auto;border-radius:12px;border:1px solid rgba(34,211,238,.4);background:#0b131b;color:#e6f6f2;padding:18px;box-shadow:0 20px 56px rgba(0,0,0,.72);}" +
      ".bs-p2-modal h3{margin:0 0 8px 0;font-size:15px;color:#fff;letter-spacing:.05em;}" +
      ".bs-p2-modal p{margin:0 0 12px 0;font-size:12px;line-height:1.5;color:#a5c0c9;}" +
      ".bs-p2-modal input[type=text]{width:100%;padding:8px 10px;margin:6px 0 12px 0;border-radius:7px;border:1px solid rgba(255,255,255,.22);background:#060a0f;color:#fff;font-family:inherit;font-size:12px;}" +
      ".bs-p2-modal-acts{display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end;margin-top:12px;}" +
      "#bs-p2-cert{padding:20px;border-radius:12px;border:2px solid #00ff9c;background:radial-gradient(circle at top right,rgba(34,211,238,.18),transparent 52%),linear-gradient(155deg,#081118,#0d1924);color:#ebfff8;}" +
      ".bs-p2-cert-k{font-size:10px;letter-spacing:.2em;color:#00ff9c;text-transform:uppercase;}" +
      ".bs-p2-cert-name{font-size:24px;font-weight:800;color:#fff;margin:8px 0 2px 0;}" +
      ".bs-p2-cert-track{font-size:15px;color:#67e8f9;margin:0 0 14px 0;}" +
      ".bs-p2-cert-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-bottom:14px;}" +
      ".bs-p2-cert-cell{padding:8px 10px;border-radius:8px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.1);}" +
      ".bs-p2-cert-cell small{display:block;font-size:9px;color:#7fa1ad;letter-spacing:.12em;}" +
      ".bs-p2-cert-cell strong{font-size:14px;color:#fff;}" +
      ".bs-p2-cert-code{font-size:10px;color:#8bb0a8;border-top:1px solid rgba(255,255,255,.12);padding-top:8px;display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;}" +
      "#bs-p2-toast-wrap{position:fixed;top:76px;right:16px;z-index:10100;display:flex;flex-direction:column;gap:8px;pointer-events:none;max-width:320px;}" +
      ".bs-p2-toast{padding:9px 12px;border-radius:8px;background:rgba(9,18,24,.95);border:1px solid rgba(0,255,156,.45);color:#e7fff6;font-size:11px;box-shadow:0 8px 24px rgba(0,0,0,.5);}" +
      ".bs-p2-toast.warn{border-color:rgba(251,191,36,.6);color:#fef3c7;}" +
      ".bs-p2-toast.err{border-color:rgba(239,68,68,.65);color:#fee2e2;}" +
      ".bs-p2-toast strong{display:block;font-size:11px;letter-spacing:.06em;margin-bottom:2px;}" +
      "@media print{body > *:not(#bs-p2-modal-bg){display:none !important;}#bs-p2-modal-bg{position:static !important;background:#081118 !important;padding:0 !important;backdrop-filter:none !important;}.bs-p2-modal{border:none !important;box-shadow:none !important;max-width:none !important;padding:0 !important;}.bs-p2-no-print{display:none !important;}#bs-p2-cert{-webkit-print-color-adjust:exact;print-color-adjust:exact;}}";
    (document.head || document.documentElement).appendChild(st);
  }

  function toast(title, msg, kind) {
    var wrap = document.getElementById("bs-p2-toast-wrap");
    if (!wrap) {
      wrap = document.createElement("div");
      wrap.id = "bs-p2-toast-wrap";
      wrap.setAttribute("data-bs-p2", "1");
      document.body.appendChild(wrap);
    }
    var el = document.createElement("div");
    el.className = "bs-p2-toast" + (kind ? " " + kind : "");
    el.innerHTML = "<strong>" + escHtml(title) + "</strong>" + escHtml(msg);
    wrap.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 3400);
  }

  function downloadBlob(content, mime, filename) {
    var blob = new Blob([content], { type: mime });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      if (a.parentNode) a.parentNode.removeChild(a);
      URL.revokeObjectURL(url);
    }, 1500);
  }

  /* ---------- Task 8: Unified XP & Level Engine ---------- */
  function rankForPct(pct) {
    if (pct >= 100) return { name: "LEAD", cls: "lead" };
    if (pct >= 80) return { name: "OPERATOR", cls: "op" };
    if (pct >= 40) return { name: "ANALYST", cls: "an" };
    if (pct > 0) return { name: "TRAINEE", cls: "tr" };
    return { name: "RECRUIT", cls: "rc" };
  }

  function rankForTotalXp(xp) {
    if (xp >= 3000) return { name: "LEAD", cls: "lead" };
    if (xp >= 1500) return { name: "OPERATOR", cls: "op" };
    if (xp >= 500) return { name: "ANALYST", cls: "an" };
    if (xp > 0) return { name: "TRAINEE", cls: "tr" };
    return { name: "RECRUIT", cls: "rc" };
  }

  function extractRangeFromStorage() {
    var raw = safeJson(lsGet(RANGE_KEY), null);
    if (!raw || typeof raw !== "object") return null;
    var xp = null;
    var roomsDone = 0;
    var seen = [];

    if (typeof raw.totalXp === "number") xp = raw.totalXp;
    else if (typeof raw.xp === "number") xp = raw.xp;
    else if (typeof raw.earnedXp === "number") xp = raw.earnedXp;

    function walk(node, depth) {
      if (!node || typeof node !== "object" || depth > 5) return;
      if (seen.indexOf(node) >= 0) return;
      seen.push(node);
      if (Array.isArray(node)) {
        for (var i = 0; i < node.length; i++) walk(node[i], depth + 1);
        return;
      }
      var isDone = (node.solved === true || node.completed === true || node.done === true || node.status === "completed" || node.status === "solved");
      if (isDone) roomsDone++;
      var keys = Object.keys(node);
      for (var j = 0; j < keys.length; j++) {
        var k = keys[j];
        var v = node[k];
        if (xp === null && /^(?:totalXp|earnedXp|rangeXp|scoreXp)$/i.test(k) && typeof v === "number") {
          xp = v;
        }
        if (v && typeof v === "object") walk(v, depth + 1);
      }
    }
    walk(raw, 0);

    var finalXp = (xp !== null) ? xp : (roomsDone * 100);
    return { xp: Math.max(0, Math.round(finalXp)), roomsDone: roomsDone };
  }

  function readVisibleText(root) {
    if (!root) return "";
    var out = "";
    var nodes = root.querySelectorAll("div, span, strong, b, p, small, button");
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (el.getAttribute("data-bs-p2") === "1") continue;
      if (el.closest && el.closest("[data-bs-p2]")) continue;
      if (el.children.length > 3) continue;
      var t = (el.textContent || "").trim();
      if (t.length > 0 && t.length < 140) out += "\n" + t;
    }
    return out;
  }

  function syncUnifiedXp() {
    var st = safeJson(lsGet(SYNC_KEY), {}) || {};
    st.labs = st.labs || { xp: 0, max: 0 };
    st.range = st.range || { xp: 0, roomsDone: 0 };
    st.ops = st.ops || { xp: 0, level: 1 };

    var bodyTxt = readVisibleText(document.body);

    var mLab = /LAB\s*XP\s*[:\-]?\s*(\d+)\s*(?:\/\s*(\d+))?/i.exec(bodyTxt);
    if (mLab) {
      st.labs.xp = Math.max(0, parseInt(mLab[1], 10) || 0);
      if (mLab[2]) st.labs.max = Math.max(0, parseInt(mLab[2], 10) || 0);
    }

    var mRange = /RANGE\s*XP\s*[:\-]?\s*(\d+)/i.exec(bodyTxt);
    var rStore = extractRangeFromStorage();
    if (mRange && rStore) {
      st.range.xp = Math.max(parseInt(mRange[1], 10) || 0, rStore.xp);
      st.range.roomsDone = rStore.roomsDone;
    } else if (mRange) {
      st.range.xp = Math.max(0, parseInt(mRange[1], 10) || 0);
    } else if (rStore) {
      st.range.xp = rStore.xp;
      st.range.roomsDone = rStore.roomsDone;
    }

    var hudCandidates = document.querySelectorAll("body > div, body > aside, body > button, body > section");
    for (var i = 0; i < hudCandidates.length; i++) {
      var hEl = hudCandidates[i];
      if (hEl.getAttribute("data-bs-p2") === "1") continue;
      var cs = window.getComputedStyle(hEl);
      if (cs.position !== "fixed") continue;
      var r = hEl.getBoundingClientRect();
      if (r.right < window.innerWidth - 60 || r.bottom < window.innerHeight - 190) continue;
      var txt = (hEl.textContent || "").replace(/\s+/g, " ");
      var mOps = /LVL\s*(\d+)[^0-9]{0,20}(\d+)\s*XP/i.exec(txt);
      if (mOps) {
        st.ops.level = parseInt(mOps[1], 10) || 1;
        st.ops.xp = parseInt(mOps[2], 10) || 0;
        hEl.setAttribute("data-bs-unified-bound", "1");
        var uTmp = st.labs.xp + st.range.xp + st.ops.xp;
        hEl.setAttribute("title", "Unified BlackStroke Total: " + uTmp + " XP (Labs " + st.labs.xp + " + Range " + st.range.xp + " + Ops " + st.ops.xp + ")");
        break;
      }
    }

    st.total = st.labs.xp + st.range.xp + st.ops.xp;
    st.level = Math.floor(st.total / 250) + 1;
    st.inLevel = st.total % 250;
    st.levelPct = Math.round((st.inLevel / 250) * 100);
    st.rank = rankForTotalXp(st.total);
    st.updatedAt = new Date().toISOString();

    lsSet(SYNC_KEY, JSON.stringify(st));
    renderXpReadouts(st);
    return st;
  }

  function scheduleXpSync() {
    clearTimeout(xpTimer);
    xpTimer = setTimeout(syncUnifiedXp, 260);
  }

  function renderXpReadouts(st) {
    var hub = document.getElementById("bs-p2-hubbar");
    if (hub) {
      var lEl = hub.querySelector("[data-k='lvl']");
      var tEl = hub.querySelector("[data-k='total']");
      var rEl = hub.querySelector("[data-k='rank']");
      var bEl = hub.querySelector("[data-k='bar']");
      var mEl = hub.querySelector("[data-k='meta']");
      if (lEl) lEl.textContent = "LVL " + st.level;
      if (tEl) tEl.textContent = st.total + " TOTAL XP";
      if (rEl) {
        rEl.textContent = st.rank.name;
        rEl.className = "bs-p2-rankpill " + st.rank.cls;
      }
      if (bEl) bEl.style.width = st.levelPct + "%";
      if (mEl) {
        var labMaxTxt = st.labs.max ? (" / " + st.labs.max) : "";
        mEl.textContent = "LABS: " + st.labs.xp + labMaxTxt + "  \u00b7  RANGE: " + st.range.xp + "  \u00b7  OPS: " + st.ops.xp + "  \u00b7  NEXT LVL: " + (250 - st.inLevel) + " XP";
      }
    }
    var pill = document.getElementById("bs-p2-minipill");
    if (pill) {
      pill.textContent = "BS SYNC \u00b7 LVL " + st.level + " \u00b7 " + st.total + " XP";
    }
    var dr = document.getElementById("bs-p2-drawer-xp");
    if (dr) {
      dr.innerHTML =
        "<strong>LVL " + st.level + " \u00b7 " + st.total + " XP (" + escHtml(st.rank.name) + ")</strong>" +
        "<div style='color:#8bb0a8;margin-top:3px;'>Labs: " + st.labs.xp + " \u00b7 Range: " + st.range.xp + " \u00b7 Ops: " + st.ops.xp + "</div>";
    }
  }

  /* Hook localStorage.setItem safely so room solves trigger instant unified sync */
  if (!window.__bsP2LsHooked && window.Storage && Storage.prototype && Storage.prototype.setItem) {
    window.__bsP2LsHooked = true;
    var origSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      origSetItem.apply(this, arguments);
      try {
        if (k !== SYNC_KEY && k !== PROFILE_KEY && k !== COMPILER_HANDOFF_KEY && k !== TOOLS_HANDOFF_KEY) {
          if (/bs|range|lab|xp|ops|progress|solve|done|blackstroke/i.test(String(k))) {
            scheduleXpSync();
          }
        }
      } catch (e) {}
    };
  }
  window.addEventListener("storage", function () { scheduleXpSync(); });

  /* ---------- Task 9: Export / Import Progress JSON ---------- */
  function collectExportPayload() {
    var data = {};
    var count = 0;
    try {
      for (var i = 0; i < window.localStorage.length; i++) {
        var k = window.localStorage.key(i);
        if (!k || k === COMPILER_HANDOFF_KEY || k === TOOLS_HANDOFF_KEY) continue;
        var val = window.localStorage.getItem(k);
        if (val !== null && val.length < 800000) {
          data[k] = val;
          count++;
        }
      }
    } catch (e) {}
    return {
      app: "BlackStroke",
      schemaVersion: 2,
      exportedAt: new Date().toISOString(),
      profile: getProfile(),
      keyCount: count,
      data: data
    };
  }

  function exportProgressJson() {
    var payload = collectExportPayload();
    if (payload.keyCount === 0) {
      toast("BACKUP EMPTY", "No saved BlackStroke progress keys found yet.", "warn");
      return;
    }
    var fname = "blackstroke_progress_" + todayIso() + ".json";
    downloadBlob(JSON.stringify(payload, null, 2), "application/json", fname);
    toast("BACKUP SAVED", "Exported " + payload.keyCount + " key(s) to " + fname);
  }

  function triggerImportJson() {
    var inp = document.createElement("input");
    inp.type = "file";
    inp.accept = ".json,application/json";
    inp.style.display = "none";
    inp.addEventListener("change", function () {
      var f = inp.files && inp.files[0];
      if (!f) return;
      var reader = new FileReader();
      reader.onload = function () {
        var parsed = safeJson(reader.result, null);
        if (!parsed || typeof parsed !== "object") {
          toast("IMPORT FAILED", "File is not valid JSON.", "err");
          return;
        }
        var dataMap = (parsed.data && typeof parsed.data === "object") ? parsed.data : parsed;
        var keys = Object.keys(dataMap);
        if (!keys.length) {
          toast("IMPORT FAILED", "No progress keys found inside that JSON.", "err");
          return;
        }
        var label = parsed.exportedAt ? ("Backup dated " + String(parsed.exportedAt).slice(0, 19).replace("T", " ")) : "Custom JSON backup";
        openConfirmModal(
          "IMPORT PROGRESS BACKUP",
          label + " containing " + keys.length + " key(s). Importing updates matching saved progress keys and reloads this page.",
          "RESTORE " + keys.length + " KEYS",
          "em",
          null,
          function () {
            var restored = 0;
            for (var i = 0; i < keys.length; i++) {
              var k = keys[i];
              var v = dataMap[k];
              if (typeof v === "string") {
                lsSet(k, v);
                restored++;
              } else if (v !== null && v !== undefined) {
                lsSet(k, JSON.stringify(v));
                restored++;
              }
            }
            toast("BACKUP RESTORED", "Imported " + restored + " key(s). Reloading...");
            setTimeout(function () { location.reload(); }, 650);
          }
        );
      };
      reader.readAsText(f);
    });
    document.body.appendChild(inp);
    inp.click();
    setTimeout(function () { if (inp.parentNode) inp.parentNode.removeChild(inp); }, 5000);
  }

  /* ---------- Task 10: Two-Step Reset Guard ---------- */
  function closeModal() {
    var m = document.getElementById("bs-p2-modal-bg");
    if (m && m.parentNode) m.parentNode.removeChild(m);
  }

  function openConfirmModal(title, desc, confirmText, btnClass, requireWord, onConfirm, extraBtn) {
    closeModal();
    var bg = document.createElement("div");
    bg.id = "bs-p2-modal-bg";
    bg.setAttribute("data-bs-p2", "1");

    var html =
      "<div class='bs-p2-modal' data-bs-p2='1'>" +
      "<h3>" + escHtml(title) + "</h3>" +
      "<p>" + escHtml(desc) + "</p>";
    if (requireWord) {
      html += "<div style='font-size:11px;color:#fca5a5;'>Type <strong>" + escHtml(requireWord) + "</strong> below to unlock confirmation:</div>" +
              "<input id='bs-p2-confirm-input' type='text' autocomplete='off' placeholder='" + escHtml(requireWord) + "' />";
    }
    html += "<div class='bs-p2-modal-acts'>" +
            (extraBtn ? "<button type='button' class='bs-p2-btn em' id='bs-p2-extra-btn'>" + escHtml(extraBtn.label) + "</button>" : "") +
            "<button type='button' class='bs-p2-btn' id='bs-p2-cancel-btn'>CANCEL</button>" +
            "<button type='button' class='bs-p2-btn " + escHtml(btnClass || "dg") + "' id='bs-p2-ok-btn'" + (requireWord ? " disabled" : "") + ">" + escHtml(confirmText || "CONFIRM") + "</button>" +
            "</div></div>";
    bg.innerHTML = html;
    document.body.appendChild(bg);

    var cancelBtn = document.getElementById("bs-p2-cancel-btn");
    var okBtn = document.getElementById("bs-p2-ok-btn");
    var inp = document.getElementById("bs-p2-confirm-input");
    var xBtn = document.getElementById("bs-p2-extra-btn");

    bg.addEventListener("click", function (ev) { if (ev.target === bg) closeModal(); });
    cancelBtn.addEventListener("click", closeModal);
    if (xBtn && extraBtn && extraBtn.onClick) {
      xBtn.addEventListener("click", function () { extraBtn.onClick(); });
    }
    if (inp) {
      inp.addEventListener("input", function () {
        okBtn.disabled = (inp.value.trim().toUpperCase() !== requireWord.toUpperCase());
      });
      setTimeout(function () { inp.focus(); }, 40);
    }
    okBtn.addEventListener("click", function () {
      closeModal();
      if (onConfirm) onConfirm();
    });
  }

  function promptResetAll() {
    openConfirmModal(
      "RESET ALL PROGRESS (STEP 2 / 2)",
      "This clears all locally saved BlackStroke progress (Labs, Range, Unified XP, and Ops counters) in this browser. Download a JSON backup first if you want a restore point.",
      "WIPE ALL PROGRESS",
      "dg",
      "RESET",
      function () {
        var toDel = [];
        try {
          for (var i = 0; i < window.localStorage.length; i++) {
            var k = window.localStorage.key(i);
            if (k && k !== PROFILE_KEY) toDel.push(k);
          }
        } catch (e) {}
        for (var j = 0; j < toDel.length; j++) lsDel(toDel[j]);
        toast("PROGRESS CLEARED", "Removed " + toDel.length + " saved key(s). Reloading...", "warn");
        setTimeout(function () { location.reload(); }, 650);
      },
      { label: "BACKUP JSON FIRST", onClick: exportProgressJson }
    );
  }

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeModal();
  });

  document.addEventListener("click", function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    if (t.closest("[data-bs-p2]")) return;
    var btn = t.closest("button, [role='button'], a");
    if (!btn) return;
    if (btn.getAttribute("data-bs-allow-once") === "1") return;

    var label = (btn.textContent || "").replace(/\s+/g, " ").trim();
    if (!label || label.length > 48) return;
    if (!/\breset\b/i.test(label)) return;

    var labsScope = isLabsPage();
    var isProgressReset = /\b(room|track|all|progress|lab|range|xp|data|score|stats)\b/i.test(label) || (labsScope && /^reset$/i.test(label));
    if (!isProgressReset) return;

    e.preventDefault();
    e.stopPropagation();
    if (e.stopImmediatePropagation) e.stopImmediatePropagation();

    var isAll = /\ball\b/i.test(label);
    openConfirmModal(
      "CONFIRM " + label.toUpperCase() + " (STEP 2 / 2)",
      isAll
        ? "You clicked a full reset control. Confirming will trigger the reset action on this page."
        : "Are you sure you want to trigger \"" + label + "\"? Solved steps or entered state in this view may be cleared.",
      "CONFIRM RESET",
      "dg",
      isAll ? "RESET" : null,
      function () {
        btn.setAttribute("data-bs-allow-once", "1");
        try { btn.click(); } catch (err) {}
        setTimeout(function () {
          btn.removeAttribute("data-bs-allow-once");
          scheduleXpSync();
        }, 180);
      },
      isAll ? { label: "BACKUP JSON FIRST", onClick: exportProgressJson } : null
    );
  }, true);

  /* ---------- Tasks 11 & 12: Bridges (labs -> compiler & tools) ---------- */
  function detectLang(code, ctx) {
    var s = String(code || "");
    var c = String(ctx || "");
    if (/\b(?:std::|cout|cin|iostream|vector<)\b/.test(s)) return "cpp";
    if (/#include\s*<stdio|#include\s*<string|\b(?:gets|strcpy|strcat|sprintf|printf|scanf)\s*\(/.test(s)) return "c";
    if (/(?:^|\n)\s*(?:def |import |from .+ import |elif )|print\s*\(/.test(s)) return "python";
    if (/\b(?:function\s+\w+|const\s+\w+\s*=|let\s+\w+\s*=|console\.log)\b/.test(s)) return "js";
    if (/\bpython\b/i.test(c)) return "python";
    if (/\bc\+\+\b/i.test(c)) return "cpp";
    if (/\bjavascript\b|\bnode\b/i.test(c)) return "js";
    return "c";
  }

  function looksLikeCode(txt) {
    var s = String(txt || "").trim();
    if (s.length < 24 || s.split("\n").length < 2) return false;
    return /(#include\s*<|\bint\s+main\s*\(|\b(?:gets|strcpy|strcat|sprintf|printf|scanf|system)\s*\(|\bdef\s+\w+\s*\(|\bfunction\s+\w*\s*\(|\bcout\s*<<)/.test(s);
  }

  function openInCompiler(code, title, ctx) {
    var lang = detectLang(code, ctx);
    var payload = { code: code, lang: lang, title: title || "Lab Snippet", ts: Date.now() };
    lsSet(COMPILER_HANDOFF_KEY, JSON.stringify(payload));
    var b64 = encodeB64(code);
    var url = "compiler.html?handoff=1";
    if (b64 && b64.length < 18000) {
      url += "#bs_lang=" + encodeURIComponent(lang) + "&bs_title=" + encodeURIComponent(title || "Lab Snippet") + "&bs_code=" + encodeURIComponent(b64);
    }
    window.open(url, "_blank", "noopener");
  }

  function openInTools(rawText, title) {
    var sel = "";
    try { sel = String(window.getSelection ? window.getSelection() : "").trim(); } catch (e) {}
    var text = sel || String(rawText || "").trim();
    if (!text) {
      toast("NOTHING TO SEND", "Highlight an encoded string or click beside a snippet.", "warn");
      return;
    }
    var payload = { text: text, title: title || "Lab Payload", ts: Date.now() };
    lsSet(TOOLS_HANDOFF_KEY, JSON.stringify(payload));
    var b64 = encodeB64(text);
    var url = "tools.html?handoff=1";
    if (b64 && b64.length < 18000) {
      url += "#bs_title=" + encodeURIComponent(title || "Lab Payload") + "&bs_payload=" + encodeURIComponent(b64);
    }
    window.open(url, "_blank", "noopener");
  }

  function syncLabsBridges() {
    if (!isLabsPage()) return;
    var root = document.getElementById("bs-range-view") || document.getElementById("bs-labs-root");
    if (!root) return;

    var ctxEl = root.querySelector("h1, h2, h3") || root;
    var roomTitle = (ctxEl.textContent || "").replace(/\s+/g, " ").trim().slice(0, 72);
    var fullCtx = (root.textContent || "").slice(0, 4000);
    var isCompRoom = /\b(?:rev[1-3]|audit[1-4]|reverse|crackme|secure\s+code\s+audit|code\s+audit|buffer\s+overflow)\b/i.test(roomTitle + " " + fullCtx.slice(0, 500));
    var isToolRoom = /\b(?:linux\s*1[12]|pcap\s*0?2|soc\s*0?3|base64|rot13|encoded\.b64|cipher\.rot|layer2\.b64|hex|auto[- ]?decod|rev\s+layer)\b/i.test(roomTitle + " " + fullCtx.slice(0, 800));

    var pres = root.querySelectorAll("pre");
    for (var i = 0; i < pres.length; i++) {
      var pre = pres[i];
      if (pre.closest && pre.closest("[data-bs-p2]")) continue;
      if (pre.previousElementSibling && pre.previousElementSibling.getAttribute("data-bs-p2-bridge") === "1") continue;
      var txt = (pre.textContent || "").trim();
      if (txt.length < 10) continue;

      var wantComp = isCompRoom || looksLikeCode(txt);
      var wantTool = isToolRoom || /(?:^[A-Za-z0-9+/=]{16,}$|\b(?:base64|rot13|hex)\b)/im.test(txt);
      if (!wantComp && !wantTool) continue;

      var bar = document.createElement("div");
      bar.className = "bs-p2-bridge-bar";
      bar.setAttribute("data-bs-p2", "1");
      bar.setAttribute("data-bs-p2-bridge", "1");

      if (wantComp) {
        (function (codeText, tTitle, tCtx) {
          var b = document.createElement("button");
          b.type = "button";
          b.className = "bs-p2-btn em";
          b.textContent = "OPEN IN COMPILER \u2192";
          b.addEventListener("click", function () { openInCompiler(codeText, tTitle, tCtx); });
          bar.appendChild(b);
        })(txt, roomTitle || "Lab Code", fullCtx.slice(0, 400));
      }
      if (wantTool) {
        (function (payText, tTitle) {
          var b2 = document.createElement("button");
          b2.type = "button";
          b2.className = "bs-p2-btn";
          b2.textContent = "OPEN IN CTF TOOLS \u2192";
          b2.addEventListener("click", function () { openInTools(payText, tTitle || "Lab Payload"); });
          bar.appendChild(b2);
        })(txt, roomTitle || "Lab Payload");
      }
      if (pre.parentNode) pre.parentNode.insertBefore(bar, pre);
    }
  }

  function findLargestTextarea() {
    var tas = document.querySelectorAll("textarea");
    var best = null;
    var bestArea = 0;
    for (var i = 0; i < tas.length; i++) {
      var ta = tas[i];
      if (ta.closest && ta.closest("[data-bs-p2]")) continue;
      var r = ta.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      var area = r.width * r.height;
      if (area > bestArea) {
        bestArea = area;
        best = ta;
      }
    }
    return best;
  }

  function renderHandoffBanner(label, text, actionBtn) {
    var old = document.getElementById("bs-p2-handoff-banner");
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var div = document.createElement("div");
    div.id = "bs-p2-handoff-banner";
    div.className = "bs-p2-handoff";
    div.setAttribute("data-bs-p2", "1");

    var left = document.createElement("span");
    left.textContent = label;
    div.appendChild(left);

    var acts = document.createElement("div");
    acts.className = "bs-p2-actions";

    if (actionBtn) acts.appendChild(actionBtn);

    var cp = document.createElement("button");
    cp.type = "button";
    cp.className = "bs-p2-btn";
    cp.textContent = "COPY SNIPPET";
    cp.addEventListener("click", function () {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { toast("COPIED", "Snippet copied to clipboard."); });
      }
    });
    acts.appendChild(cp);

    var cls = document.createElement("button");
    cls.type = "button";
    cls.className = "bs-p2-btn";
    cls.textContent = "DISMISS";
    cls.addEventListener("click", function () { if (div.parentNode) div.parentNode.removeChild(div); });
    acts.appendChild(cls);

    div.appendChild(acts);
    var main = document.querySelector("main") || document.body;
    main.insertBefore(div, main.firstChild);
  }

  function parseHashParams() {
    var h = (location.hash || "").replace(/^#/, "");
    var out = {};
    if (!h) return out;
    var parts = h.split("&");
    for (var i = 0; i < parts.length; i++) {
      var idx = parts[i].indexOf("=");
      if (idx > 0) {
        out[parts[i].slice(0, idx)] = decodeURIComponent(parts[i].slice(idx + 1));
      }
    }
    return out;
  }

  function consumeCompilerHandoff() {
    if (!isCompilerPage()) return;
    var hp = parseHashParams();
    var code = hp.bs_code ? decodeB64(hp.bs_code) : "";
    var lang = hp.bs_lang || "";
    var title = hp.bs_title || "Labs Snippet";

    if (!code && /handoff=1/.test(location.search || "")) {
      var saved = safeJson(lsGet(COMPILER_HANDOFF_KEY), null);
      if (saved && saved.code && (!saved.ts || Date.now() - saved.ts < 600000)) {
        code = saved.code;
        lang = lang || saved.lang || "";
        title = saved.title || title;
      }
    }
    if (!code) return;
    try { history.replaceState(null, "", location.pathname); } catch (e) {}

    var langLabel = lang === "cpp" ? "C++" : (lang === "python" ? "Python" : (lang === "js" ? "JavaScript" : "C"));

    function applyCode() {
      var tabs = document.querySelectorAll("button, [role='tab'], option");
      for (var i = 0; i < tabs.length; i++) {
        var el = tabs[i];
        var txt = (el.textContent || "").trim().toLowerCase();
        var match = (lang === "cpp" && /^c\+\+$/.test(txt)) ||
                    (lang === "c" && /^c$/.test(txt)) ||
                    (lang === "python" && /^(python|py)$/.test(txt)) ||
                    (lang === "js" && /^(js|javascript)$/.test(txt));
        if (match && el.tagName !== "OPTION") {
          try { el.click(); } catch (e) {}
          break;
        }
      }

      setTimeout(function () {
        var applied = false;
        var cm = document.querySelector(".CodeMirror");
        if (cm && cm.CodeMirror && typeof cm.CodeMirror.setValue === "function") {
          cm.CodeMirror.setValue(code);
          applied = true;
        } else {
          var ta = findLargestTextarea();
          if (ta) {
            ta.value = code;
            ta.dispatchEvent(new Event("input", { bubbles: true }));
            ta.dispatchEvent(new Event("change", { bubbles: true }));
            applied = true;
          }
        }
        renderHandoffBanner(
          (applied ? "Loaded from Labs: " : "Ready to paste from Labs: ") + title + " (" + langLabel + ")",
          code,
          null
        );
      }, 220);
    }

    setTimeout(applyCode, 200);
  }

  function consumeToolsHandoff() {
    if (!isToolsPage()) return;
    var hp = parseHashParams();
    var text = hp.bs_payload ? decodeB64(hp.bs_payload) : "";
    var title = hp.bs_title || "Labs Payload";

    if (!text && /handoff=1/.test(location.search || "")) {
      var saved = safeJson(lsGet(TOOLS_HANDOFF_KEY), null);
      if (saved && saved.text && (!saved.ts || Date.now() - saved.ts < 600000)) {
        text = saved.text;
        title = saved.title || title;
      }
    }
    if (!text) return;
    try { history.replaceState(null, "", location.pathname); } catch (e) {}

    setTimeout(function () {
      var ta = findLargestTextarea();
      var applied = false;
      if (ta) {
        ta.value = text;
        ta.dispatchEvent(new Event("input", { bubbles: true }));
        ta.dispatchEvent(new Event("change", { bubbles: true }));
        applied = true;
      }
      var decBtn = null;
      var btns = document.querySelectorAll("button");
      for (var i = 0; i < btns.length; i++) {
        var btxt = (btns[i].textContent || "").trim();
        if (/auto[- ]?decod|decode all|run decod|analyze/i.test(btxt)) {
          var targetBtn = btns[i];
          decBtn = document.createElement("button");
          decBtn.type = "button";
          decBtn.className = "bs-p2-btn em";
          decBtn.textContent = "RUN DECODER";
          decBtn.addEventListener("click", function () { targetBtn.click(); });
          break;
        }
      }
      renderHandoffBanner(
        (applied ? "Loaded payload from Labs: " : "Payload ready from Labs: ") + title + " (" + text.length + " chars)",
        text,
        decBtn
      );
    }, 240);
  }

  /* ---------- Tasks 13 & 14: Hub Filters, Search, Track Ranks & Cert Card ---------- */
  function findTrackGrid(hub) {
    var candidates = hub.querySelectorAll("div, section, ul");
    var best = null;
    var bestScore = 0;
    for (var i = 0; i < candidates.length; i++) {
      var el = candidates[i];
      if (el.getAttribute("data-bs-p2") === "1" || (el.closest && el.closest("[data-bs-p2]"))) continue;
      var kids = el.children;
      if (!kids || kids.length < 3 || kids.length > 24) continue;
      var cs = window.getComputedStyle(el);
      var isGrid = cs.display === "grid" || cs.display === "flex";
      if (!isGrid) continue;
      var cardHits = 0;
      for (var j = 0; j < kids.length; j++) {
        var kt = (kids[j].textContent || "");
        if (kt.length > 20 && /(\d+\s*\/\s*\d+|\d+\s*%|EASY|MED|HARD|XP|ROOM|LAB|OPEN|ENTER|LAUNCH)/i.test(kt)) {
          cardHits++;
        }
      }
      if (cardHits >= 3) {
        var score = cardHits * 10 - (kids.length === 9 ? -20 : 0);
        if (kids.length >= 6 && kids.length <= 12) score += 15;
        if (score > bestScore) {
          bestScore = score;
          best = el;
        }
      }
    }
    return best;
  }

  function getCardProgress(card) {
    var txt = (card.textContent || "").replace(/\s+/g, " ");
    var rx = /(\d{1,2})\s*\/\s*(\d{1,2})/g;
    var m;
    var bestDone = 0;
    var bestTotal = 0;
    while ((m = rx.exec(txt)) !== null) {
      var a = parseInt(m[1], 10);
      var b = parseInt(m[2], 10);
      if (b >= 1 && b <= 60 && a >= 0 && a <= b) {
        bestDone = a;
        bestTotal = b;
        break;
      }
    }
    if (bestTotal > 0) {
      return { done: bestDone, total: bestTotal, pct: Math.round((bestDone / bestTotal) * 100), has: true };
    }
    var mp = /(\d{1,3})\s*%/.exec(txt);
    if (mp) {
      var p = Math.min(100, Math.max(0, parseInt(mp[1], 10) || 0));
      return { done: p >= 100 ? 1 : 0, total: 1, pct: p, has: true };
    }
    if (/\b(?:complete|completed|mastered|100%)\b/i.test(txt)) {
      return { done: 1, total: 1, pct: 100, has: true };
    }
    return { done: 0, total: 0, pct: 0, has: false };
  }

  function getCardTitle(card) {
    var h = card.querySelector("h1, h2, h3, h4, strong, b");
    if (h) return (h.textContent || "").replace(/\s+/g, " ").trim().slice(0, 52);
    return (card.textContent || "").replace(/\s+/g, " ").trim().slice(0, 38) || "BlackStroke Track";
  }

  function xmlEsc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");
  }

  function openCertModal(trackTitle, pct, roomsDone, roomsTotal, rankObj) {
    closeModal();
    var st = syncUnifiedXp();
    var profile = getProfile();
    var dateStr = todayIso();
    var roomsStr = roomsTotal > 0 ? (roomsDone + " / " + roomsTotal) : (pct + "%");

    function makeCode(pName) {
      return "BS-CERT-" + fnvHash(pName + "|" + trackTitle + "|" + st.total + "|" + pct + "|" + dateStr);
    }

    var bg = document.createElement("div");
    bg.id = "bs-p2-modal-bg";
    bg.setAttribute("data-bs-p2", "1");
    bg.innerHTML =
      "<div class='bs-p2-modal' data-bs-p2='1'>" +
      "<div id='bs-p2-cert'>" +
      "<div class='bs-p2-cert-k'>BLACKSTROKE CYBER RANGE \u00b7 OFFLINE COMPLETION CARD</div>" +
      "<div class='bs-p2-cert-name' id='bs-p2-cn'>" + escHtml(profile) + "</div>" +
      "<div class='bs-p2-cert-track'>" + escHtml(trackTitle) + "</div>" +
      "<div class='bs-p2-cert-grid'>" +
      "<div class='bs-p2-cert-cell'><small>RANK</small><strong>" + escHtml(rankObj.name) + "</strong></div>" +
      "<div class='bs-p2-cert-cell'><small>PROGRESS</small><strong>" + pct + "% (" + escHtml(roomsStr) + ")</strong></div>" +
      "<div class='bs-p2-cert-cell'><small>UNIFIED XP</small><strong>" + st.total + " XP (LVL " + st.level + ")</strong></div>" +
      "<div class='bs-p2-cert-cell'><small>DATE ISSUED</small><strong>" + dateStr + "</strong></div>" +
      "</div>" +
      "<div class='bs-p2-cert-code'><span>BLACKSTROKE OFFLINE VERIFICATION</span><span id='bs-p2-cc'>" + makeCode(profile) + "</span></div>" +
      "</div>" +
      "<div class='bs-p2-no-print' style='margin-top:12px;'>" +
      "<div style='font-size:10px;color:#8bb0a8;letter-spacing:.08em;'>OPERATIVE HANDLE</div>" +
      "<input id='bs-p2-handle-inp' type='text' value='" + escHtml(profile) + "' maxlength='40' />" +
      "</div>" +
      "<div class='bs-p2-modal-acts bs-p2-no-print'>" +
      "<button type='button' class='bs-p2-btn' id='bs-p2-cert-svg'>DOWNLOAD SVG</button>" +
      "<button type='button' class='bs-p2-btn em' id='bs-p2-cert-print'>PRINT / SAVE PDF</button>" +
      "<button type='button' class='bs-p2-btn' id='bs-p2-cert-close'>CLOSE</button>" +
      "</div></div>";
    document.body.appendChild(bg);

    var inp = document.getElementById("bs-p2-handle-inp");
    var cn = document.getElementById("bs-p2-cn");
    var cc = document.getElementById("bs-p2-cc");
    inp.addEventListener("input", function () {
      var v = inp.value.trim() || "AMRajput";
      lsSet(PROFILE_KEY, v);
      cn.textContent = v;
      cc.textContent = makeCode(v);
    });
    bg.addEventListener("click", function (ev) { if (ev.target === bg) closeModal(); });
    document.getElementById("bs-p2-cert-close").addEventListener("click", closeModal);
    document.getElementById("bs-p2-cert-print").addEventListener("click", function () { window.print(); });
    document.getElementById("bs-p2-cert-svg").addEventListener("click", function () {
      var p = getProfile();
      var code = makeCode(p);
      var svg =
        "<svg xmlns='http://www.w3.org/2000/svg' width='900' height='460' viewBox='0 0 900 460'>" +
        "<defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>" +
        "<stop offset='0%' stop-color='#081118'/><stop offset='100%' stop-color='#0f2230'/>" +
        "</linearGradient></defs>" +
        "<rect width='900' height='460' rx='18' fill='url(#g)' stroke='#00ff9c' stroke-width='4'/>" +
        "<rect x='24' y='24' width='852' height='412' rx='12' fill='none' stroke='rgba(34,211,238,0.35)' stroke-width='1.5'/>" +
        "<text x='56' y='78' fill='#00ff9c' font-family='Consolas,monospace' font-size='16' letter-spacing='4'>BLACKSTROKE CYBER RANGE // COMPLETION CARD</text>" +
        "<text x='56' y='152' fill='#ffffff' font-family='Consolas,monospace' font-size='48' font-weight='700'>" + xmlEsc(p) + "</text>" +
        "<text x='56' y='198' fill='#67e8f9' font-family='Consolas,monospace' font-size='26'>" + xmlEsc(trackTitle) + "</text>" +
        "<g font-family='Consolas,monospace'>" +
        "<rect x='56' y='240' width='180' height='92' rx='10' fill='rgba(255,255,255,0.05)' stroke='rgba(255,255,255,0.16)'/>" +
        "<text x='74' y='270' fill='#7fa1ad' font-size='13'>RANK</text><text x='74' y='308' fill='#fbbf24' font-size='26' font-weight='700'>" + xmlEsc(rankObj.name) + "</text>" +
        "<rect x='254' y='240' width='196' height='92' rx='10' fill='rgba(255,255,255,0.05)' stroke='rgba(255,255,255,0.16)'/>" +
        "<text x='272' y='270' fill='#7fa1ad' font-size='13'>PROGRESS</text><text x='272' y='308' fill='#ffffff' font-size='24' font-weight='700'>" + pct + "% (" + xmlEsc(roomsStr) + ")</text>" +
        "<rect x='468' y='240' width='200' height='92' rx='10' fill='rgba(255,255,255,0.05)' stroke='rgba(255,255,255,0.16)'/>" +
        "<text x='486' y='270' fill='#7fa1ad' font-size='13'>UNIFIED XP</text><text x='486' y='308' fill='#00ff9c' font-size='24' font-weight='700'>" + st.total + " XP</text>" +
        "<rect x='686' y='240' width='158' height='92' rx='10' fill='rgba(255,255,255,0.05)' stroke='rgba(255,255,255,0.16)'/>" +
        "<text x='704' y='270' fill='#7fa1ad' font-size='13'>ISSUED</text><text x='704' y='308' fill='#ffffff' font-size='20' font-weight='700'>" + dateStr + "</text>" +
        "</g>" +
        "<line x1='56' y1='372' x2='844' y2='372' stroke='rgba(255,255,255,0.14)'/>" +
        "<text x='56' y='406' fill='#8bb0a8' font-family='Consolas,monospace' font-size='15'>LEVEL " + st.level + "  |  OFFLINE VERIFICATION: " + xmlEsc(code) + "</text>" +
        "</svg>";
      downloadBlob(svg, "image/svg+xml", "blackstroke_card_" + todayIso() + ".svg");
      toast("CARD SAVED", "Downloaded SVG completion card.");
    });
  }

  function classifyTrackTier(card) {
    var cached = card.getAttribute("data-bs-tier");
    if (cached === "EASY" || cached === "MED" || cached === "HARD") return cached;
    if (!document.getElementById("bs-p2-tier-style")) {
      var ts = document.createElement("style");
      ts.id = "bs-p2-tier-style";
      ts.textContent =
        ".bs-p2-tier{padding:2px 7px;border-radius:999px;font-size:9px;font-weight:700;letter-spacing:.09em;border:1px solid;}" +
        ".bs-p2-tier.EASY{color:#00ff9c;background:rgba(0,255,156,.12);border-color:rgba(0,255,156,.42);}" +
        ".bs-p2-tier.MED{color:#38bdf8;background:rgba(56,189,248,.12);border-color:rgba(56,189,248,.42);}" +
        ".bs-p2-tier.HARD{color:#fb7185;background:rgba(251,113,133,.14);border-color:rgba(251,113,133,.48);}";
      (document.head || document.documentElement).appendChild(ts);
    }
    var attrTxt = (
      (card.getAttribute("data-diff") || "") + " " +
      (card.getAttribute("data-difficulty") || "") + " " +
      (card.getAttribute("data-level") || "") + " " +
      (card.getAttribute("data-tier") || "") + " " +
      (card.className || "") + " " +
      (card.getAttribute("aria-label") || "")
    );
    var rawTxt = (card.textContent || "").replace(/\s+/g, " ")
      .replace(/RANK:\s*(?:RECRUIT|TRAINEE|ANALYST|OPERATOR|LEAD)/gi, "")
      .replace(/\bCARD\b/g, "");
    var badgeTxt = "";
    var bs = card.querySelectorAll("span, small, em, b, strong");
    for (var bi = 0; bi < bs.length; bi++) {
      var be = bs[bi];
      if (be.closest && be.closest("[data-bs-p2]")) continue;
      var bt = (be.textContent || "").trim();
      if (bt.length > 0 && bt.length <= 22) badgeTxt += " " + bt;
    }
    var tier = "";
    var checkPrimary = (attrTxt + " " + badgeTxt).toLowerCase();
    var hasE = /\b(?:easy|beginner|starter|novice|basic|intro|introductory|fundamentals?|foundation|tier\s*1|lvl\s*1|level\s*1|101)\b/i.test(checkPrimary);
    var hasM = /\b(?:med|medium|intermediate|standard|core|tier\s*2|lvl\s*2|level\s*2)\b/i.test(checkPrimary);
    var hasH = /\b(?:hard|advanced|expert|insane|elite|master|tier\s*3|lvl\s*3|level\s*3)\b/i.test(checkPrimary);
    if (hasE && !hasM && !hasH) tier = "EASY";
    else if (hasM && !hasE && !hasH) tier = "MED";
    else if (hasH && !hasE && !hasM) tier = "HARD";
    else if (hasE && hasH) tier = "MED";

    if (!tier) {
      var allTxt = rawTxt.toLowerCase();
      var ae = /\b(?:easy|beginner|starter|novice|basic|intro|fundamentals?|foundation|tier\s*1|lvl\s*1|level\s*1)\b/i.test(allTxt);
      var am = /\b(?:med|medium|intermediate|standard|tier\s*2|lvl\s*2|level\s*2)\b/i.test(allTxt);
      var ah = /\b(?:hard|advanced|expert|insane|elite|master|tier\s*3|lvl\s*3|level\s*3)\b/i.test(allTxt);
      if (ae && !am && !ah) tier = "EASY";
      else if (am && !ae && !ah) tier = "MED";
      else if (ah && !ae && !am) tier = "HARD";
    }
    if (!tier) {
      var title = getCardTitle(card).toLowerCase();
      var probe = title + " " + rawTxt.slice(0, 160).toLowerCase();
      if (/\b(?:linux|terminal|cli|shell|osint|recon|sandbox|encod|base64|hash|getting\s*started|foundations?|primer|warmup|crypto\s*basics|cryptography|cipher)\b/.test(probe)) {
        tier = "EASY";
      } else if (/\b(?:reverse|crackme|\brev\b|binary|pwn|exploit|audit|secure\s*code|malware|privesc|priv\s*esc|buffer|heap|kernel|active\s*dir|red\s*team|boss)\b/.test(probe)) {
        tier = "HARD";
      } else {
        tier = "MED";
      }
    }
    card.setAttribute("data-bs-tier", tier);
    return tier;
  }

  function applyHubFilters(grid) {
    if (!grid) return;
    var cards = grid.children;
    var shown = 0;
    var total = 0;
    var q = activeSearch.trim().toLowerCase();

    for (var i = 0; i < cards.length; i++) {
      var card = cards[i];
      if (card.getAttribute("data-bs-p2") === "1") continue;
      total++;
      if (card.getAttribute("data-bs-orig-disp") === null) {
        card.setAttribute("data-bs-orig-disp", card.style.display || "");
      }
      var txt = (card.textContent || "").replace(/\s+/g, " ");
      var prog = getCardProgress(card);
      var match = true;

      var cTier = classifyTrackTier(card);
      if (activeFilter === "EASY") match = (cTier === "EASY");
      else if (activeFilter === "MED") match = (cTier === "MED");
      else if (activeFilter === "HARD") match = (cTier === "HARD");
      else if (activeFilter === "INCOMPLETE") match = (!prog.has || prog.pct < 100);
      else if (activeFilter === "COMPLETE") match = (prog.has && prog.pct >= 100);

      if (match && q) match = txt.toLowerCase().indexOf(q) >= 0;

      if (match) {
        card.style.display = card.getAttribute("data-bs-orig-disp");
        shown++;
      } else {
        card.style.display = "none";
      }
    }

    /* bs-p2-chip-counts */
    var tCounts = { ALL: 0, EASY: 0, MED: 0, HARD: 0, INCOMPLETE: 0, COMPLETE: 0 };
    for (var ci = 0; ci < cards.length; ci++) {
      var cc = cards[ci];
      if (cc.getAttribute("data-bs-p2") === "1") continue;
      tCounts.ALL++;
      tCounts[classifyTrackTier(cc)]++;
      var cp2 = getCardProgress(cc);
      if (cp2.has && cp2.pct >= 100) tCounts.COMPLETE++;
      else tCounts.INCOMPLETE++;
    }
    var fChips = document.querySelectorAll(".bs-p2-chip");
    for (var fi = 0; fi < fChips.length; fi++) {
      var fk = fChips[fi].getAttribute("data-f");
      if (fk && tCounts.hasOwnProperty(fk)) fChips[fi].textContent = fk + " (" + tCounts[fk] + ")";
    }
    var cnt = document.getElementById("bs-p2-fcount");
    if (cnt) cnt.textContent = shown + " / " + total + " shown";

    var empty = document.getElementById("bs-p2-empty");
    if (shown === 0 && total > 0) {
      if (!empty) {
        empty = document.createElement("div");
        empty.id = "bs-p2-empty";
        empty.setAttribute("data-bs-p2", "1");
        empty.innerHTML = "No tracks match this filter. <button type='button' class='bs-p2-btn em' id='bs-p2-clear-f'>SHOW ALL</button>";
        if (grid.parentNode) grid.parentNode.insertBefore(empty, grid.nextSibling);
        document.getElementById("bs-p2-clear-f").addEventListener("click", function () {
          activeFilter = "ALL";
          activeSearch = "";
          var s = document.getElementById("bs-p2-search");
          if (s) s.value = "";
          updateChipUi();
          applyHubFilters(grid);
        });
      }
    } else if (empty && empty.parentNode) {
      empty.parentNode.removeChild(empty);
    }
  }

  function updateChipUi() {
    var chips = document.querySelectorAll(".bs-p2-chip");
    for (var i = 0; i < chips.length; i++) {
      var c = chips[i];
      if (c.getAttribute("data-f") === activeFilter) c.classList.add("active");
      else c.classList.remove("active");
    }
  }

  function applyTrackRanks(grid) {
    if (!grid) return;
    var cards = grid.children;
    for (var i = 0; i < cards.length; i++) {
      var card = cards[i];
      if (card.getAttribute("data-bs-p2") === "1") continue;
      if (card.querySelector(".bs-p2-rank-row")) continue;

      var prog = getCardProgress(card);
      var rk = rankForPct(prog.pct);
      var title = getCardTitle(card);

      var row = document.createElement("div");
      row.className = "bs-p2-rank-row";
      row.setAttribute("data-bs-p2", "1");

      var pill = document.createElement("span");
      pill.className = "bs-p2-rankpill " + rk.cls;
      pill.textContent = "RANK: " + rk.name;
      row.appendChild(pill);
      var tVal = classifyTrackTier(card);
      var tPill = document.createElement("span");
      tPill.className = "bs-p2-tier " + tVal;
      tPill.textContent = tVal;
      row.appendChild(tPill);

      if (prog.has && prog.pct >= 100) {
        (function (tTitle, pProg, rObj) {
          var cb = document.createElement("button");
          cb.type = "button";
          cb.className = "bs-p2-btn gd";
          cb.style.padding = "3px 8px";
          cb.style.fontSize = "10px";
          cb.textContent = "CARD";
          cb.addEventListener("click", function (ev) {
            ev.stopPropagation();
            ev.preventDefault();
            openCertModal(tTitle, pProg.pct, pProg.done, pProg.total, rObj);
          });
          row.appendChild(cb);
        })(title, prog, rk);
      }
      card.appendChild(row);
    }
  }

  function mountHubUi() {
    var hub = document.getElementById("bs-range-hub");
    if (!hub) return;

    if (!document.getElementById("bs-p2-hubbar")) {
      var bar = document.createElement("div");
      bar.id = "bs-p2-hubbar";
      bar.setAttribute("data-bs-p2", "1");
      bar.innerHTML =
        "<div class='bs-p2-xpbox'>" +
          "<div class='bs-p2-xptop'>" +
            "<span class='bs-p2-lvl' data-k='lvl'>LVL 1</span>" +
            "<span class='bs-p2-total' data-k='total'>0 TOTAL XP</span>" +
            "<span class='bs-p2-rankpill rc' data-k='rank'>RECRUIT</span>" +
          "</div>" +
          "<div class='bs-p2-bar'><i data-k='bar' style='width:0%'></i></div>" +
          "<div class='bs-p2-xpmeta' data-k='meta'>LABS: 0  \u00b7  RANGE: 0  \u00b7  OPS: 0</div>" +
        "</div>" +
        "<div class='bs-p2-actions'>" +
          "<button type='button' class='bs-p2-btn em' id='bs-p2-exp-btn'>EXPORT JSON</button>" +
          "<button type='button' class='bs-p2-btn' id='bs-p2-imp-btn'>IMPORT JSON</button>" +
          "<button type='button' class='bs-p2-btn gd' id='bs-p2-ovcard-btn'>OPERATIVE CARD</button>" +
          "<button type='button' class='bs-p2-btn dg' id='bs-p2-resetall-btn'>RESET ALL</button>" +
        "</div>";
      hub.insertBefore(bar, hub.firstChild);

      document.getElementById("bs-p2-exp-btn").addEventListener("click", exportProgressJson);
      document.getElementById("bs-p2-imp-btn").addEventListener("click", triggerImportJson);
      document.getElementById("bs-p2-resetall-btn").addEventListener("click", promptResetAll);
      document.getElementById("bs-p2-ovcard-btn").addEventListener("click", function () {
        var st = syncUnifiedXp();
        var grid = findTrackGrid(hub);
        var sumDone = 0;
        var sumTotal = 0;
        if (grid) {
          for (var i = 0; i < grid.children.length; i++) {
            var c = grid.children[i];
            if (c.getAttribute("data-bs-p2") === "1") continue;
            var pg = getCardProgress(c);
            if (pg.total > 0) { sumDone += pg.done; sumTotal += pg.total; }
          }
        }
        var pct = sumTotal > 0 ? Math.round((sumDone / sumTotal) * 100) : Math.min(100, Math.round(st.total / 30));
        openCertModal("ALL CYBER RANGE TRACKS", pct, sumDone, sumTotal, st.rank);
      });
      syncUnifiedXp();
    }

    var grid = findTrackGrid(hub);
    if (!grid) return;

    if (!document.getElementById("bs-p2-filterbar")) {
      var fb = document.createElement("div");
      fb.id = "bs-p2-filterbar";
      fb.setAttribute("data-bs-p2", "1");
      var filters = ["ALL", "EASY", "MED", "HARD", "INCOMPLETE", "COMPLETE"];
      var chipHtml = "";
      for (var i = 0; i < filters.length; i++) {
        chipHtml += "<button type='button' class='bs-p2-chip" + (filters[i] === activeFilter ? " active" : "") + "' data-f='" + filters[i] + "'>" + filters[i] + "</button>";
      }
      fb.innerHTML =
        "<div class='bs-p2-chips'>" + chipHtml + "</div>" +
        "<div class='bs-p2-searchwrap'>" +
          "<input id='bs-p2-search' type='text' placeholder='Search tracks or rooms...' value='" + escHtml(activeSearch) + "' />" +
          "<span id='bs-p2-fcount'></span>" +
        "</div>";
      grid.parentNode.insertBefore(fb, grid);

      var btns = fb.querySelectorAll(".bs-p2-chip");
      for (var j = 0; j < btns.length; j++) {
        btns[j].addEventListener("click", function () {
          activeFilter = this.getAttribute("data-f");
          updateChipUi();
          applyHubFilters(findTrackGrid(hub));
        });
      }
      var sInp = document.getElementById("bs-p2-search");
      sInp.addEventListener("input", function () {
        activeSearch = sInp.value || "";
        applyHubFilters(findTrackGrid(hub));
      });
    }

    applyTrackRanks(grid);
    applyHubFilters(grid);
  }

  /* Compact bottom-left sync pill on non-labs pages (never collides with OPS pill on right) */
  function mountMiniPill() {
    if (isLabsPage() || document.getElementById("bs-p2-minipill")) return;
    var pill = document.createElement("button");
    pill.id = "bs-p2-minipill";
    pill.type = "button";
    pill.setAttribute("data-bs-p2", "1");
    pill.textContent = "BS SYNC";

    var dr = document.createElement("div");
    dr.id = "bs-p2-drawer";
    dr.setAttribute("data-bs-p2", "1");
    dr.innerHTML =
      "<div id='bs-p2-drawer-xp'>Syncing...</div>" +
      "<div style='display:flex;flex-wrap:wrap;gap:6px;'>" +
        "<button type='button' class='bs-p2-btn em' id='bs-p2-dr-exp'>EXPORT JSON</button>" +
        "<button type='button' class='bs-p2-btn' id='bs-p2-dr-imp'>IMPORT JSON</button>" +
        "<button type='button' class='bs-p2-btn gd' id='bs-p2-dr-card'>CARD</button>" +
        "<button type='button' class='bs-p2-btn dg' id='bs-p2-dr-rst'>RESET ALL</button>" +
      "</div>";

    document.body.appendChild(pill);
    document.body.appendChild(dr);

    pill.addEventListener("click", function () {
      var open = dr.style.display === "flex";
      dr.style.display = open ? "none" : "flex";
      if (!open) syncUnifiedXp();
    });
    document.getElementById("bs-p2-dr-exp").addEventListener("click", exportProgressJson);
    document.getElementById("bs-p2-dr-imp").addEventListener("click", triggerImportJson);
    document.getElementById("bs-p2-dr-rst").addEventListener("click", promptResetAll);
    document.getElementById("bs-p2-dr-card").addEventListener("click", function () {
      dr.style.display = "none";
      var st = syncUnifiedXp();
      openCertModal("BLACKSTROKE OPERATIVE SUMMARY", Math.min(100, Math.round(st.total / 30)), 0, 0, st.rank);
    });
  }

  function runDomSync() {
    if (isLabsPage()) {
      mountHubUi();
      syncLabsBridges();
    } else {
      mountMiniPill();
    }
    syncUnifiedXp();
  }

  function boot() {
    injectStyles();
    runDomSync();
    consumeCompilerHandoff();
    consumeToolsHandoff();

    if (window.MutationObserver && !obs) {
      obs = new MutationObserver(function (muts) {
        var relevant = false;
        for (var i = 0; i < muts.length; i++) {
          var tgt = muts[i].target;
          if (!tgt) continue;
          if (tgt.nodeType === 1 && (tgt.getAttribute("data-bs-p2") === "1" || (tgt.closest && tgt.closest("[data-bs-p2]")))) {
            continue;
          }
          relevant = true;
          break;
        }
        if (!relevant) return;
        clearTimeout(domTimer);
        domTimer = setTimeout(runDomSync, 280);
      });
      var watchRoot = document.getElementById("bs-labs-root") || document.getElementById("bs-range-hub") || document.body;
      obs.observe(watchRoot, { childList: true, subtree: true });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
  window.addEventListener("load", function () {
    setTimeout(runDomSync, 240);
    setTimeout(runDomSync, 850);
  });
})();