/* ==========================================================================
   BLACK STROKE v5 — PHASE 4: XP ENGINE, CTF TOOLKIT & SYNCED SCRATCHPAD
   Pure JS, offline-ready (file:/// safe), zero RAF loops, cross-tab sync.
   Hotkey: Alt+O  |  Terminal: ops, xp, badges, streak, ctf, note
   ========================================================================== */
(function () {
  "use strict";

  var XP_KEY    = "bs_v5_ops_xp_v1";
  var NOTES_KEY = "bs_v5_ops_notes_v1";
  var SESS_KEY  = "bs_v5_ops_sess_v1";

  var LEVELS = [
    { lvl: 1,  xp: 0,    rank: "RECRUIT" },
    { lvl: 2,  xp: 100,  rank: "SCRIPT KIDDIE" },
    { lvl: 3,  xp: 250,  rank: "RECON SCOUT" },
    { lvl: 4,  xp: 450,  rank: "PACKET SNIFFER" },
    { lvl: 5,  xp: 700,  rank: "EXPLOIT RUNNER" },
    { lvl: 6,  xp: 1000, rank: "SHELL BREAKER" },
    { lvl: 7,  xp: 1400, rank: "CRYPTO WRAITH" },
    { lvl: 8,  xp: 1900, rank: "BINARY GHOST" },
    { lvl: 9,  xp: 2500, rank: "RED TEAM LEAD" },
    { lvl: 10, xp: 3200, rank: "APEX OPERATOR" }
  ];

  var BADGES = [
    { id: "first_boot",  title: "FIRST BOOT",    desc: "Initialized Phase 4 Ops Deck." },
    { id: "full_recon",  title: "FULL RECON",    desc: "Visited index, compiler & learn." },
    { id: "shell_ops",   title: "SHELL ACCESS",  desc: "Opened the tactical terminal." },
    { id: "intel_read",  title: "INTEL ANALYST", desc: "Opened a dossier or CTF debrief." },
    { id: "vs_match",    title: "VS MATCHUP",    desc: "Compared two CTFs head-to-head." },
    { id: "code_forge",  title: "CODE FORGE",    desc: "Used a compiler toolbar action." },
    { id: "crypto_lab",  title: "CRYPTO LAB",    desc: "Ran an encoder/decoder tool." },
    { id: "hash_slinger",title: "HASH SLINGER",  desc: "Analyzed or hashed via SHA-256." },
    { id: "field_scribe",title: "FIELD SCRIBE",  desc: "Saved a note to Scratchpad." },
    { id: "streak_2",    title: "STREAK x2",     desc: "Logged in 2 consecutive days." },
    { id: "rank_up",     title: "RANK UP",       desc: "Reached Level 2 or higher." },
    { id: "zero_lag",    title: "ZERO LAG",      desc: "Kept Turbo Mode running at boot." }
  ];

  var TOOL_LIST = [
    { id: "b64",  label: "Base64" },
    { id: "hex",  label: "Hex" },
    { id: "bin",  label: "Binary" },
    { id: "url",  label: "URL" },
    { id: "rot",  label: "ROT" },
    { id: "xor",  label: "XOR" },
    { id: "hash", label: "Hash/ID" },
    { id: "jwt",  label: "JWT" }
  ];

  /* ---------- Safe Storage ---------- */
  function lsGet(k, d) {
    try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; }
    catch (e) { return d; }
  }
  function lsSet(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {}
  }
  function ssGet(k, d) {
    try { var v = sessionStorage.getItem(k); return v ? JSON.parse(v) : d; }
    catch (e) { return d; }
  }
  function ssSet(k, v) {
    try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) {}
  }

  function todayStr() {
    var d = new Date();
    var m = String(d.getMonth() + 1).padStart(2, "0");
    var day = String(d.getDate()).padStart(2, "0");
    return d.getFullYear() + "-" + m + "-" + day;
  }
  function yesterdayStr() {
    var d = new Date(Date.now() - 86400000);
    var m = String(d.getMonth() + 1).padStart(2, "0");
    var day = String(d.getDate()).padStart(2, "0");
    return d.getFullYear() + "-" + m + "-" + day;
  }
  function timeNow() {
    var d = new Date();
    return String(d.getHours()).padStart(2, "0") + ":" +
           String(d.getMinutes()).padStart(2, "0") + ":" +
           String(d.getSeconds()).padStart(2, "0");
  }
  function currentPageName() {
    var p = (window.location.pathname || "").toLowerCase();
    if (p.indexOf("compiler") !== -1) return "compiler";
    if (p.indexOf("learn") !== -1) return "learn";
    return "index";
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

  /* ---------- XP & Badge State ---------- */
  function defaultXp() {
    return {
      xp: 0,
      pages: {},
      badges: {},
      awards: {},
      toolsUsed: {},
      streak: 0,
      lastDay: ""
    };
  }
  function defaultNotes() {
    return {
      activeId: "general",
      items: [
        { id: "general", title: "GENERAL", text: "", updated: "" },
        { id: "loot",    title: "FLAGS & LOOT", text: "", updated: "" },
        { id: "todo",    title: "TODO", text: "- [ ] Review writeups\n", updated: "" }
      ]
    };
  }

  var xpState = Object.assign(defaultXp(), lsGet(XP_KEY, {}));
  var notesState = lsGet(NOTES_KEY, null);
  if (!notesState || !Array.isArray(notesState.items) || !notesState.items.length) {
    notesState = defaultNotes();
  }
  var sessState = ssGet(SESS_KEY, { compXp: 0, lastCompTs: 0, shell: false });

  function calcLevel(totalXp) {
    var cur = LEVELS[0];
    for (var i = 0; i < LEVELS.length; i++) {
      if (totalXp >= LEVELS[i].xp) cur = LEVELS[i];
    }
    if (cur.lvl < 10) {
      var nxt = LEVELS[cur.lvl];
      var span = Math.max(1, nxt.xp - cur.xp);
      return {
        lvl: cur.lvl,
        rank: cur.rank,
        curXp: totalXp,
        floor: cur.xp,
        ceil: nxt.xp,
        pct: Math.min(100, Math.round(((totalXp - cur.xp) / span) * 100))
      };
    }
    var extra = totalXp - 3200;
    var pLvl = 10 + Math.floor(extra / 800);
    var pFloor = 3200 + (pLvl - 10) * 800;
    var pCeil = pFloor + 800;
    return {
      lvl: pLvl,
      rank: "APEX OPERATOR",
      curXp: totalXp,
      floor: pFloor,
      ceil: pCeil,
      pct: Math.min(100, Math.round(((totalXp - pFloor) / 800) * 100))
    };
  }

  function saveXp() {
    lsSet(XP_KEY, xpState);
    updatePill();
    if (activeTab === "xp" && isOpen()) renderXpTab();
  }

  function saveNotes(quiet) {
    lsSet(NOTES_KEY, notesState);
    if (!quiet) {
      var stEl = document.getElementById("bs-p4-note-status");
      if (stEl) stEl.textContent = "SAVED \u00b7 " + timeNow();
    }
  }

  function unlockBadge(id, silent) {
    if (xpState.badges[id]) return false;
    var def = BADGES.find(function (b) { return b.id === id; });
    if (!def) return false;
    xpState.badges[id] = Date.now();
    xpState.xp += 25;
    saveXp();
    if (!silent) {
      toast("BADGE // " + def.title, def.desc + " (+25 XP)", "xp", 3000);
    }
    var lv = calcLevel(xpState.xp);
    if (lv.lvl >= 2 && !xpState.badges.rank_up) {
      unlockBadge("rank_up", false);
    }
    return true;
  }

  function awardXp(amount, reason, uniqueKey, silent) {
    if (uniqueKey) {
      if (xpState.awards[uniqueKey]) return false;
      xpState.awards[uniqueKey] = 1;
    }
    var before = calcLevel(xpState.xp).lvl;
    xpState.xp += amount;
    var after = calcLevel(xpState.xp);
    saveXp();
    if (!silent) {
      toast("XP // +" + amount, reason, "xp", 2200);
    }
    if (after.lvl > before) {
      toast("LEVEL UP // LV " + after.lvl, "Rank unlocked: " + after.rank, "xp", 3400);
      if (after.lvl >= 2) unlockBadge("rank_up", false);
    }
    return true;
  }

  function runBootXpChecks() {
    var page = currentPageName();
    var today = todayStr();

    unlockBadge("first_boot", true);

    if (!xpState.pages[page]) {
      xpState.pages[page] = 1;
      awardXp(25, "Recon complete: " + page + ".html", "visit_" + page, true);
    }
    if (xpState.pages.index && xpState.pages.compiler && xpState.pages.learn) {
      unlockBadge("full_recon", true);
    }

    if (xpState.lastDay !== today) {
      xpState.streak = (xpState.lastDay === yesterdayStr()) ? ((xpState.streak || 0) + 1) : 1;
      xpState.lastDay = today;
      awardXp(20, "Daily check-in (Streak x" + xpState.streak + ")", "day_" + today, true);
      if (xpState.streak >= 2) unlockBadge("streak_2", true);
    }

    if (document.documentElement.classList.contains("bs-perf-turbo")) {
      unlockBadge("zero_lag", true);
    }
    saveXp();
  }

  /* ---------- Pure-JS UTF-8, Base64, Hex, Binary, ROT, XOR, JWT, SHA-256 ---------- */
  function utf8ToBytes(str) {
    if (typeof TextEncoder !== "undefined") return new TextEncoder().encode(str);
    var s = unescape(encodeURIComponent(str));
    var out = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
    return out;
  }
  function bytesToUtf8(bytes) {
    if (typeof TextDecoder !== "undefined") return new TextDecoder("utf-8", { fatal: false }).decode(bytes);
    var bin = "";
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return decodeURIComponent(escape(bin));
  }
  function b64Encode(str) {
    var bytes = utf8ToBytes(str);
    var bin = "";
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }
  function b64Decode(str) {
    var clean = str.trim().replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/");
    while (clean.length % 4) clean += "=";
    var bin = atob(clean);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytesToUtf8(bytes);
  }
  function hexEncode(str) {
    var bytes = utf8ToBytes(str);
    var parts = [];
    for (var i = 0; i < bytes.length; i++) parts.push(("0" + bytes[i].toString(16)).slice(-2));
    return parts.join(" ");
  }
  function hexToBytes(hexStr) {
    var clean = hexStr.replace(/0x/gi, "").replace(/[^0-9a-fA-F]/g, "");
    if (!clean.length || clean.length % 2 !== 0) throw new Error("Hex length must be even and contain only 0-9, a-f.");
    var out = new Uint8Array(clean.length / 2);
    for (var i = 0; i < out.length; i++) out[i] = parseInt(clean.substr(i * 2, 2), 16);
    return out;
  }
  function hexDecode(str) {
    return bytesToUtf8(hexToBytes(str));
  }
  function binEncode(str) {
    var bytes = utf8ToBytes(str);
    var parts = [];
    for (var i = 0; i < bytes.length; i++) parts.push(("00000000" + bytes[i].toString(2)).slice(-8));
    return parts.join(" ");
  }
  function binDecode(str) {
    var tokens = str.trim().split(/[\s,_-]+/).filter(Boolean);
    var bytes = [];
    if (tokens.length === 1 && /^[01]+$/.test(tokens[0])) {
      if (tokens[0].length % 8 !== 0) throw new Error("Continuous binary length must be a multiple of 8.");
      for (var i = 0; i < tokens[0].length; i += 8) bytes.push(parseInt(tokens[0].substr(i, 8), 2));
    } else {
      for (var j = 0; j < tokens.length; j++) {
        if (!/^[01]{1,8}$/.test(tokens[j])) throw new Error("Invalid binary group: " + tokens[j]);
        bytes.push(parseInt(tokens[j], 2));
      }
    }
    return bytesToUtf8(new Uint8Array(bytes));
  }
  function rotShift(str, shift) {
    var s = ((shift % 26) + 26) % 26;
    return str.replace(/[a-zA-Z]/g, function (c) {
      var code = c.charCodeAt(0);
      var base = code >= 97 ? 97 : 65;
      return String.fromCharCode(((code - base + s) % 26) + base);
    });
  }
  function xorRun(input, keyStr, inputIsHex) {
    if (!keyStr) throw new Error("Enter a repeating XOR key.");
    var data = inputIsHex ? hexToBytes(input) : utf8ToBytes(input);
    var key = utf8ToBytes(keyStr);
    var out = new Uint8Array(data.length);
    var ascii = "";
    var hex = [];
    for (var i = 0; i < data.length; i++) {
      var v = data[i] ^ key[i % key.length];
      out[i] = v;
      hex.push(("0" + v.toString(16)).slice(-2));
      ascii += (v >= 32 && v <= 126) ? String.fromCharCode(v) : ".";
    }
    return { ascii: ascii, hex: hex.join(" ") };
  }

  /* Pure-JS SHA-256 (FIPS 180-4) — works offline on file:/// */
  var SHA_K = [
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
  ];
  function rotr(n, b) { return (n >>> b) | (n << (32 - b)); }
  function sha256Hex(str) {
    var msg = utf8ToBytes(str);
    var origLen = msg.length;
    var bitLen = origLen * 8;
    var padLen = ((origLen + 9 + 63) & ~63);
    var padded = new Uint8Array(padLen);
    padded.set(msg);
    padded[origLen] = 0x80;
    var hi = Math.floor(bitLen / 0x100000000);
    var lo = bitLen >>> 0;
    padded[padLen - 8] = (hi >>> 24) & 255;
    padded[padLen - 7] = (hi >>> 16) & 255;
    padded[padLen - 6] = (hi >>> 8) & 255;
    padded[padLen - 5] = hi & 255;
    padded[padLen - 4] = (lo >>> 24) & 255;
    padded[padLen - 3] = (lo >>> 16) & 255;
    padded[padLen - 2] = (lo >>> 8) & 255;
    padded[padLen - 1] = lo & 255;

    var h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
    var h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
    var w = new Uint32Array(64);

    for (var off = 0; off < padLen; off += 64) {
      for (var i = 0; i < 16; i++) {
        w[i] = ((padded[off + i*4] << 24) | (padded[off + i*4 + 1] << 16) | (padded[off + i*4 + 2] << 8) | padded[off + i*4 + 3]) >>> 0;
      }
      for (var j = 16; j < 64; j++) {
        var s0 = rotr(w[j-15], 7) ^ rotr(w[j-15], 18) ^ (w[j-15] >>> 3);
        var s1 = rotr(w[j-2], 17) ^ rotr(w[j-2], 19) ^ (w[j-2] >>> 10);
        w[j] = (w[j-16] + s0 + w[j-7] + s1) >>> 0;
      }
      var a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
      for (var k = 0; k < 64; k++) {
        var S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        var ch = (e & f) ^ ((~e) & g);
        var t1 = (h + S1 + ch + SHA_K[k] + w[k]) >>> 0;
        var S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        var maj = (a & b) ^ (a & c) ^ (b & c);
        var t2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0;
        d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
      h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
    }
    return [h0,h1,h2,h3,h4,h5,h6,h7].map(function (v) { return ("00000000" + v.toString(16)).slice(-8); }).join("");
  }

  function shannonEntropy(str) {
    if (!str.length) return 0;
    var freq = {};
    for (var i = 0; i < str.length; i++) freq[str[i]] = (freq[str[i]] || 0) + 1;
    var H = 0, len = str.length;
    for (var ch in freq) {
      var p = freq[ch] / len;
      H -= p * (Math.log(p) / Math.LN2);
    }
    return H;
  }

  function analyzeString(raw) {
    var s = raw.trim();
    var matches = [];
    if (/^[0-9a-f]{8}$/i.test(s)) matches.push("CRC32 / 32-bit Hex");
    if (/^[0-9a-f]{32}$/i.test(s)) matches.push("MD5 / NTLM / LM (128-bit)");
    if (/^[0-9a-f]{40}$/i.test(s)) matches.push("SHA-1 / RIPEMD-160 (160-bit)");
    if (/^[0-9a-f]{56}$/i.test(s)) matches.push("SHA-224 (224-bit)");
    if (/^[0-9a-f]{64}$/i.test(s)) matches.push("SHA-256 / BLAKE2s (256-bit)");
    if (/^[0-9a-f]{96}$/i.test(s)) matches.push("SHA-384 (384-bit)");
    if (/^[0-9a-f]{128}$/i.test(s)) matches.push("SHA-512 / Whirlpool (512-bit)");
    if (/^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(s)) matches.push("bcrypt");
    if (/^\$argon2(i|d|id)\$/.test(s)) matches.push("Argon2");
    if (/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]*$/.test(s)) matches.push("JWT Token");
    if (/^\d{10}$/.test(s)) matches.push("Unix Timestamp (sec) -> " + new Date(parseInt(s, 10) * 1000).toUTCString());
    if (/^\d{13}$/.test(s)) matches.push("Unix Timestamp (ms) -> " + new Date(parseInt(s, 10)).toUTCString());
    if (/^[01\s]{8,}$/.test(s) && s.replace(/\s+/g, "").length % 8 === 0) matches.push("8-bit Binary");
    if (/^(?:0x)?[0-9a-f]{2}(?:[\s:-]*(?:0x)?[0-9a-f]{2})+$/i.test(s) && !matches.length) matches.push("Hex Byte Sequence");
    if (/^[A-Za-z0-9+/]+={0,2}$/.test(s) && s.length >= 8 && s.length % 4 === 0) matches.push("Possible Base64");
    var ent = shannonEntropy(raw);
    return {
      len: raw.length,
      trimLen: s.length,
      bits: s.length * 4,
      entropy: ent.toFixed(3),
      matches: matches.length ? matches : ["No standard hash signature matched (plain text / custom)."]
    };
  }

  function decodeJwt(tok) {
    var parts = tok.trim().split(".");
    if (parts.length < 2) throw new Error("Expected JWT format: header.payload.signature");
    var hdr = JSON.parse(b64Decode(parts[0]));
    var pay = JSON.parse(b64Decode(parts[1]));
    var notes = [];
    if (pay.iat) notes.push("iat: " + new Date(pay.iat * 1000).toUTCString());
    if (pay.exp) {
      var expMs = pay.exp * 1000;
      notes.push("exp: " + new Date(expMs).toUTCString() + (expMs < Date.now() ? " [EXPIRED]" : " [VALID]"));
    }
    if (hdr.alg && String(hdr.alg).toLowerCase() === "none") notes.push("ALERT: alg='none' (unsigned token)");
    return {
      out: "HEADER:\n" + JSON.stringify(hdr, null, 2) + "\n\nPAYLOAD:\n" + JSON.stringify(pay, null, 2) +
           "\n\nSIGNATURE:\n" + (parts[2] || "(empty)"),
      meta: notes.length ? notes.join("\n") : "Decoded offline (signature not verified)."
    };
  }

  /* ---------- UI State ---------- */
  var activeTab = "xp";
  var activeTool = "b64";
  var toolDir = "enc";
  var rotVal = 13;
  var xorHexIn = false;
  var resetArmed = false;
  var delArmed = false;
  var noteTimer = null;

  function isOpen() {
    var bg = document.getElementById("bs-v5-ops-bg");
    return !!(bg && bg.classList.contains("is-open"));
  }

  function updatePill() {
    var lvlEl = document.getElementById("bs-p4-pill-lvl");
    var fillEl = document.getElementById("bs-p4-pill-fill");
    if (!lvlEl || !fillEl) return;
    var info = calcLevel(xpState.xp);
    lvlEl.textContent = "LVL " + info.lvl + " \u00b7 " + info.curXp + " XP";
    fillEl.style.width = info.pct + "%";
  }

  function openOps(tab) {
    ensureUi();
    var bg = document.getElementById("bs-v5-ops-bg");
    if (!bg) return;
    if (tab) activeTab = tab;
    switchTab(activeTab);
    bg.classList.add("is-open");
    sfx("lock");
  }
  function closeOps() {
    var bg = document.getElementById("bs-v5-ops-bg");
    if (bg) bg.classList.remove("is-open");
    resetArmed = false;
    delArmed = false;
    sfx("key");
  }
  function toggleOps(tab) {
    if (isOpen()) {
      if (tab && tab !== activeTab) switchTab(tab);
      else closeOps();
    } else {
      openOps(tab || activeTab);
    }
  }

  function switchTab(t) {
    activeTab = t;
    document.querySelectorAll(".bs-p4-tab").forEach(function (b) {
      b.classList.toggle("is-active", b.getAttribute("data-p4tab") === t);
    });
    document.querySelectorAll(".bs-p4-pane").forEach(function (p) {
      p.classList.toggle("is-active", p.getAttribute("data-p4pane") === t);
    });
    if (t === "xp") renderXpTab();
    else if (t === "ctf") renderToolOpts();
    else if (t === "notes") renderNotesTab();
  }

  /* ---------- Render XP & Badges ---------- */
  function renderXpTab() {
    var pane = document.querySelector('.bs-p4-pane[data-p4pane="xp"]');
    if (!pane) return;
    var info = calcLevel(xpState.xp);
    var earnedCount = Object.keys(xpState.badges).length;
    var pagesCount = Object.keys(xpState.pages).length;
    var badgesHtml = BADGES.map(function (b) {
      var got = !!xpState.badges[b.id];
      return '<div class="bs-p4-badge' + (got ? ' is-earned' : '') + '">' +
               '<div class="bs-p4-badge-t"><span>' + escHtml(b.title) + '</span><span>' + (got ? '\u2713' : '\u2014') + '</span></div>' +
               '<div class="bs-p4-badge-d">' + escHtml(b.desc) + '</div>' +
             '</div>';
    }).join("");

    pane.innerHTML =
      '<div class="bs-p4-xp-card">' +
        '<div class="bs-p4-xp-top">' +
          '<span class="bs-p4-lvl-big">LEVEL ' + info.lvl + '</span>' +
          '<span class="bs-p4-rank-lbl">' + escHtml(info.rank) + '</span>' +
        '</div>' +
        '<div class="bs-p4-xp-track"><div class="bs-p4-xp-fill" style="width:' + info.pct + '%"></div></div>' +
        '<div class="bs-p4-xp-meta">' +
          '<span>' + info.curXp + ' / ' + info.ceil + ' XP</span>' +
          '<span>' + (info.ceil - info.curXp) + ' XP TO NEXT</span>' +
        '</div>' +
      '</div>' +
      '<div class="bs-p4-stats">' +
        '<div class="bs-p4-stat"><strong>' + (xpState.streak || 1) + 'd</strong><span>STREAK</span></div>' +
        '<div class="bs-p4-stat"><strong>' + pagesCount + '/3</strong><span>PAGES</span></div>' +
        '<div class="bs-p4-stat"><strong>' + earnedCount + '/' + BADGES.length + '</strong><span>BADGES</span></div>' +
      '</div>' +
      '<div class="bs-p4-label" style="margin-top:4px;">ACHIEVEMENTS</div>' +
      '<div class="bs-p4-badges">' + badgesHtml + '</div>' +
      '<div class="bs-p4-row" style="justify-content:space-between;margin-top:auto;padding-top:6px;border-top:1px solid rgba(255,255,255,0.08);">' +
        '<span style="font-size:0.58rem;color:rgba(255,255,255,0.45);">SYNCED ACROSS ALL PAGES</span>' +
        '<button type="button" class="bs-p4-btn is-danger' + (resetArmed ? ' is-armed' : '') + '" id="bs-p4-xp-reset">' +
          (resetArmed ? 'CONFIRM RESET?' : 'RESET XP') +
        '</button>' +
      '</div>';

    var rb = document.getElementById("bs-p4-xp-reset");
    if (rb) {
      rb.addEventListener("click", function () {
        if (!resetArmed) {
          resetArmed = true;
          rb.classList.add("is-armed");
          rb.textContent = "CONFIRM RESET?";
          return;
        }
        resetArmed = false;
        xpState = defaultXp();
        runBootXpChecks();
        renderXpTab();
        toast("XP // RESET", "Operator progression reinitialized.", "warn", 2200);
      });
    }
  }

  /* ---------- Render CTF Toolkit ---------- */
  function buildToolPane(pane) {
    var btns = TOOL_LIST.map(function (t) {
      return '<button type="button" class="bs-p4-btn' + (t.id === activeTool ? ' is-active' : '') + '" data-p4tool="' + t.id + '">' + t.label + '</button>';
    }).join("");

    pane.innerHTML =
      '<div class="bs-p4-tool-grid" id="bs-p4-tool-grid">' + btns + '</div>' +
      '<div class="bs-p4-tool-opts" id="bs-p4-tool-opts"></div>' +
      '<div class="bs-p4-label">INPUT</div>' +
      '<textarea id="bs-p4-t-in" class="bs-p4-textarea" placeholder="Paste text, hex, Base64, hash, or JWT..."></textarea>' +
      '<div class="bs-p4-row">' +
        '<button type="button" class="bs-p4-btn is-primary" id="bs-p4-t-run">RUN</button>' +
        '<button type="button" class="bs-p4-btn" id="bs-p4-t-swap">SWAP \u21c4</button>' +
        '<button type="button" class="bs-p4-btn" id="bs-p4-t-copy">COPY</button>' +
        '<button type="button" class="bs-p4-btn" id="bs-p4-t-tonote">\u2192 NOTE</button>' +
        '<button type="button" class="bs-p4-btn" id="bs-p4-t-clr">CLR</button>' +
      '</div>' +
      '<div class="bs-p4-label">OUTPUT</div>' +
      '<textarea id="bs-p4-t-out" class="bs-p4-textarea" readonly placeholder="Result appears here..."></textarea>' +
      '<div id="bs-p4-t-meta" class="bs-p4-meta-box" style="display:none;"></div>';

    pane.querySelectorAll("[data-p4tool]").forEach(function (b) {
      b.addEventListener("click", function () {
        activeTool = b.getAttribute("data-p4tool");
        pane.querySelectorAll("[data-p4tool]").forEach(function (x) { x.classList.toggle("is-active", x === b); });
        renderToolOpts();
        runActiveTool(true);
        sfx("key");
      });
    });
    document.getElementById("bs-p4-t-run").addEventListener("click", function () { runActiveTool(false); });
    document.getElementById("bs-p4-t-swap").addEventListener("click", function () {
      var inp = document.getElementById("bs-p4-t-in");
      var out = document.getElementById("bs-p4-t-out");
      if (!out.value) return;
      inp.value = out.value;
      out.value = "";
      if (["b64","hex","bin","url"].indexOf(activeTool) !== -1) {
        toolDir = (toolDir === "enc") ? "dec" : "enc";
        renderToolOpts();
      }
      sfx("ping");
    });
    document.getElementById("bs-p4-t-copy").addEventListener("click", function () {
      copyStr(document.getElementById("bs-p4-t-out").value, "Toolkit output copied.");
    });
    document.getElementById("bs-p4-t-tonote").addEventListener("click", function () {
      var val = document.getElementById("bs-p4-t-out").value;
      if (!val) return;
      appendToActiveNote("[" + activeTool.toUpperCase() + " " + timeNow() + "]\n" + val);
      toast("SCRATCHPAD // APPENDED", "Sent output to active note.", "", 1900);
      sfx("lock");
    });
    document.getElementById("bs-p4-t-clr").addEventListener("click", function () {
      document.getElementById("bs-p4-t-in").value = "";
      document.getElementById("bs-p4-t-out").value = "";
      var m = document.getElementById("bs-p4-t-meta");
      m.style.display = "none";
      m.classList.remove("is-err");
    });
    document.getElementById("bs-p4-t-in").addEventListener("keydown", function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); runActiveTool(false); }
    });
    renderToolOpts();
  }

  function renderToolOpts() {
    var box = document.getElementById("bs-p4-tool-opts");
    if (!box) return;
    if (["b64","hex","bin","url"].indexOf(activeTool) !== -1) {
      box.innerHTML =
        '<span>MODE:</span>' +
        '<button type="button" class="bs-p4-btn' + (toolDir === "enc" ? ' is-active' : '') + '" id="bs-p4-dir-enc">ENCODE</button>' +
        '<button type="button" class="bs-p4-btn' + (toolDir === "dec" ? ' is-active' : '') + '" id="bs-p4-dir-dec">DECODE</button>';
      document.getElementById("bs-p4-dir-enc").addEventListener("click", function () { toolDir = "enc"; renderToolOpts(); });
      document.getElementById("bs-p4-dir-dec").addEventListener("click", function () { toolDir = "dec"; renderToolOpts(); });
    } else if (activeTool === "rot") {
      box.innerHTML =
        '<span>SHIFT: <strong id="bs-p4-rot-lbl">' + rotVal + '</strong></span>' +
        '<input type="range" id="bs-p4-rot-sl" min="0" max="25" value="' + rotVal + '" />' +
        '<button type="button" class="bs-p4-btn" id="bs-p4-rot-13">ROT13</button>' +
        '<button type="button" class="bs-p4-btn" id="bs-p4-rot-brute">BRUTE 26</button>';
      document.getElementById("bs-p4-rot-sl").addEventListener("input", function () {
        rotVal = parseInt(this.value, 10) || 0;
        document.getElementById("bs-p4-rot-lbl").textContent = rotVal;
      });
      document.getElementById("bs-p4-rot-13").addEventListener("click", function () {
        rotVal = 13;
        renderToolOpts();
        runActiveTool(false);
      });
      document.getElementById("bs-p4-rot-brute").addEventListener("click", function () {
        var inp = document.getElementById("bs-p4-t-in").value;
        var out = document.getElementById("bs-p4-t-out");
        if (!inp) return;
        var lines = [];
        for (var s = 0; s < 26; s++) lines.push(("0" + s).slice(-2) + ": " + rotShift(inp, s));
        out.value = lines.join("\n");
        showToolMeta("All 26 Caesar shifts generated.", false);
        recordToolXp("rot");
      });
    } else if (activeTool === "xor") {
      box.innerHTML =
        '<span>KEY:</span>' +
        '<input type="text" id="bs-p4-xor-key" class="bs-p4-input" placeholder="e.g. secret" />' +
        '<label style="display:inline-flex;align-items:center;gap:4px;cursor:pointer;">' +
          '<input type="checkbox" id="bs-p4-xor-hex"' + (xorHexIn ? ' checked' : '') + ' />HEX IN' +
        '</label>';
      document.getElementById("bs-p4-xor-hex").addEventListener("change", function () { xorHexIn = this.checked; });
    } else if (activeTool === "hash") {
      box.innerHTML =
        '<span>OFFLINE:</span>' +
        '<button type="button" class="bs-p4-btn is-active" id="bs-p4-hash-id">RUN ID + SHA-256</button>';
      document.getElementById("bs-p4-hash-id").addEventListener("click", function () { runActiveTool(false); });
    } else if (activeTool === "jwt") {
      box.innerHTML = '<span>OFFLINE JWT HEADER / PAYLOAD DECODER</span>';
    }
  }

  function showToolMeta(txt, isErr) {
    var m = document.getElementById("bs-p4-t-meta");
    if (!m) return;
    if (!txt) { m.style.display = "none"; return; }
    m.textContent = txt;
    m.classList.toggle("is-err", !!isErr);
    m.style.display = "block";
  }

  function recordToolXp(toolId) {
    if (!xpState.toolsUsed[toolId]) {
      xpState.toolsUsed[toolId] = 1;
      awardXp(10, "CTF tool used: " + toolId.toUpperCase(), "tool_" + toolId, false);
    }
    if (toolId === "hash") unlockBadge("hash_slinger", false);
    else unlockBadge("crypto_lab", false);
  }

  function runActiveTool(silentIfEmpty) {
    var inpEl = document.getElementById("bs-p4-t-in");
    var outEl = document.getElementById("bs-p4-t-out");
    if (!inpEl || !outEl) return;
    var raw = inpEl.value;
    if (!raw) {
      if (!silentIfEmpty) showToolMeta("Enter input first.", true);
      return;
    }
    try {
      var res = "", meta = "";
      if (activeTool === "b64") {
        res = (toolDir === "enc") ? b64Encode(raw) : b64Decode(raw);
        meta = "Base64 " + (toolDir === "enc" ? "encoded" : "decoded") + " (UTF-8 safe).";
      } else if (activeTool === "hex") {
        res = (toolDir === "enc") ? hexEncode(raw) : hexDecode(raw);
        meta = "Hex " + (toolDir === "enc" ? "encoded" : "decoded") + ".";
      } else if (activeTool === "bin") {
        res = (toolDir === "enc") ? binEncode(raw) : binDecode(raw);
        meta = "Binary " + (toolDir === "enc" ? "encoded (8-bit)" : "decoded") + ".";
      } else if (activeTool === "url") {
        res = (toolDir === "enc") ? encodeURIComponent(raw) : decodeURIComponent(raw.replace(/\+/g, " "));
        meta = "URL " + (toolDir === "enc" ? "encoded" : "decoded") + ".";
      } else if (activeTool === "rot") {
        res = rotShift(raw, rotVal);
        meta = "Applied Caesar shift +" + rotVal + ".";
      } else if (activeTool === "xor") {
        var keyEl = document.getElementById("bs-p4-xor-key");
        var xr = xorRun(raw, keyEl ? keyEl.value : "", xorHexIn);
        res = xr.ascii + "\n\nHEX:\n" + xr.hex;
        meta = "Repeating-key XOR complete.";
      } else if (activeTool === "hash") {
        var info = analyzeString(raw);
        var digest = sha256Hex(raw);
        res = "SHA-256:\n" + digest + "\n\nIDENTIFIED:\n- " + info.matches.join("\n- ");
        meta = "Length: " + info.trimLen + " chars | Shannon Entropy: " + info.entropy + " bits/char";
      } else if (activeTool === "jwt") {
        var j = decodeJwt(raw);
        res = j.out;
        meta = j.meta;
      }
      outEl.value = res;
      showToolMeta(meta, false);
      recordToolXp(activeTool);
      sfx("ping");
    } catch (e) {
      outEl.value = "";
      showToolMeta("ERROR: " + (e && e.message ? e.message : String(e)), true);
    }
  }

  /* ---------- Synced Scratchpad ---------- */
  function getActiveNote() {
    var found = notesState.items.find(function (n) { return n.id === notesState.activeId; });
    if (!found) {
      found = notesState.items[0];
      notesState.activeId = found.id;
    }
    return found;
  }

  function appendToActiveNote(block) {
    var note = getActiveNote();
    note.text = (note.text ? note.text.replace(/\s*$/, "\n\n") : "") + block + "\n";
    note.updated = timeNow();
    saveNotes(false);
    unlockBadge("field_scribe", false);
    if (activeTab === "notes" && isOpen()) {
      var ta = document.getElementById("bs-p4-note-area");
      if (ta) ta.value = note.text;
      updateNoteStats(note.text);
    }
  }

  function updateNoteStats(txt) {
    var st = document.getElementById("bs-p4-note-count");
    if (!st) return;
    var words = txt.trim() ? txt.trim().split(/\s+/).length : 0;
    st.textContent = words + " words \u00b7 " + txt.length + " chars";
  }

  function renderNotesTab() {
    var pane = document.querySelector('.bs-p4-pane[data-p4pane="notes"]');
    if (!pane) return;
    var note = getActiveNote();
    var chips = notesState.items.map(function (n) {
      return '<button type="button" class="bs-p4-btn' + (n.id === note.id ? ' is-active' : '') + '" data-p4note="' + escHtml(n.id) + '">' + escHtml(n.title) + '</button>';
    }).join("");

    pane.innerHTML =
      '<div class="bs-p4-note-tabs">' + chips +
        '<button type="button" class="bs-p4-btn is-primary" id="bs-p4-n-add" title="New note">+</button>' +
      '</div>' +
      '<div class="bs-p4-note-bar">' +
        '<input type="text" id="bs-p4-n-title" class="bs-p4-input" style="max-width:190px;padding:4px 7px;font-size:0.66rem;" value="' + escHtml(note.title) + '" />' +
        '<span class="bs-p4-note-status" id="bs-p4-note-status">' + (note.updated ? ('SAVED \u00b7 ' + escHtml(note.updated)) : 'READY') + '</span>' +
      '</div>' +
      '<textarea id="bs-p4-note-area" class="bs-p4-textarea" placeholder="Flags, payloads, recon notes, reminders... synced across all pages."></textarea>' +
      '<div class="bs-p4-row" style="justify-content:space-between;">' +
        '<span class="bs-p4-note-status" id="bs-p4-note-count"></span>' +
        '<div class="bs-p4-row">' +
          '<button type="button" class="bs-p4-btn" id="bs-p4-n-copy">COPY</button>' +
          '<button type="button" class="bs-p4-btn" id="bs-p4-n-ts">+ TIME</button>' +
          '<button type="button" class="bs-p4-btn" id="bs-p4-n-md">.MD</button>' +
          '<button type="button" class="bs-p4-btn" id="bs-p4-n-exp">JSON</button>' +
          '<button type="button" class="bs-p4-btn" id="bs-p4-n-imp">IMP</button>' +
          '<button type="button" class="bs-p4-btn is-danger' + (delArmed ? ' is-armed' : '') + '" id="bs-p4-n-del">' + (delArmed ? 'SURE?' : 'DEL') + '</button>' +
        '</div>' +
      '</div>' +
      '<input type="file" id="bs-p4-n-file" accept=".json,application/json" style="display:none;" />';

    var ta = document.getElementById("bs-p4-note-area");
    ta.value = note.text;
    updateNoteStats(note.text);

    pane.querySelectorAll("[data-p4note]").forEach(function (b) {
      b.addEventListener("click", function () {
        delArmed = false;
        notesState.activeId = b.getAttribute("data-p4note");
        saveNotes(true);
        renderNotesTab();
        sfx("key");
      });
    });

    document.getElementById("bs-p4-n-add").addEventListener("click", function () {
      delArmed = false;
      var id = "n_" + Date.now();
      notesState.items.push({ id: id, title: "NOTE " + (notesState.items.length + 1), text: "", updated: timeNow() });
      notesState.activeId = id;
      saveNotes(false);
      renderNotesTab();
      sfx("ping");
    });

    document.getElementById("bs-p4-n-title").addEventListener("input", function () {
      note.title = (this.value || "NOTE").slice(0, 24);
      saveNotes(true);
      var chip = pane.querySelector('[data-p4note="' + note.id + '"]');
      if (chip) chip.textContent = note.title;
    });

    ta.addEventListener("input", function () {
      note.text = ta.value;
      note.updated = timeNow();
      updateNoteStats(ta.value);
      var stEl = document.getElementById("bs-p4-note-status");
      if (stEl) stEl.textContent = "SAVING...";
      clearTimeout(noteTimer);
      noteTimer = setTimeout(function () {
        saveNotes(false);
        if (ta.value.trim().length >= 3) unlockBadge("field_scribe", false);
      }, 240);
    });

    document.getElementById("bs-p4-n-copy").addEventListener("click", function () { copyStr(ta.value, "Note copied."); });
    document.getElementById("bs-p4-n-ts").addEventListener("click", function () {
      var stamp = "[" + todayStr() + " " + timeNow() + "] ";
      var pos = ta.selectionStart || ta.value.length;
      ta.value = ta.value.slice(0, pos) + stamp + ta.value.slice(pos);
      note.text = ta.value;
      note.updated = timeNow();
      saveNotes(false);
      updateNoteStats(ta.value);
      ta.focus();
    });
    document.getElementById("bs-p4-n-md").addEventListener("click", function () {
      downloadFile((note.title.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "note") + ".md", "# " + note.title + "\n\n" + note.text, "text/markdown");
    });
    document.getElementById("bs-p4-n-exp").addEventListener("click", function () {
      downloadFile("blackstroke-notes-" + todayStr() + ".json", JSON.stringify(notesState, null, 2), "application/json");
    });
    document.getElementById("bs-p4-n-imp").addEventListener("click", function () {
      document.getElementById("bs-p4-n-file").click();
    });
    document.getElementById("bs-p4-n-file").addEventListener("change", function () {
      var f = this.files && this.files[0];
      if (!f) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var parsed = JSON.parse(String(reader.result || ""));
          if (!parsed || !Array.isArray(parsed.items) || !parsed.items.length) throw new Error("Invalid format");
          notesState = parsed;
          saveNotes(false);
          renderNotesTab();
          toast("SCRATCHPAD // IMPORTED", parsed.items.length + " note(s) loaded.", "", 2200);
        } catch (e) {
          toast("IMPORT // ERROR", "Not a valid BlackStroke notes JSON.", "warn", 2600);
        }
      };
      reader.readAsText(f);
    });
    document.getElementById("bs-p4-n-del").addEventListener("click", function () {
      if (!delArmed) {
        delArmed = true;
        this.classList.add("is-armed");
        this.textContent = "SURE?";
        return;
      }
      delArmed = false;
      if (notesState.items.length <= 1) {
        note.text = "";
        note.updated = timeNow();
      } else {
        notesState.items = notesState.items.filter(function (n) { return n.id !== note.id; });
        notesState.activeId = notesState.items[0].id;
      }
      saveNotes(false);
      renderNotesTab();
    });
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

  /* ---------- Mount UI ---------- */
  function ensureUi() {
    if (!document.getElementById("bs-v5-ops-pill")) {
      var pill = document.createElement("button");
      pill.type = "button";
      pill.id = "bs-v5-ops-pill";
      pill.title = "Open Phase 4 Ops Deck (Alt+O)";
      pill.innerHTML =
        '<span class="bs-p4-pill-lvl" id="bs-p4-pill-lvl">LVL 1</span>' +
        '<span class="bs-p4-pill-bar"><span class="bs-p4-pill-fill" id="bs-p4-pill-fill"></span></span>' +
        '<span class="bs-p4-pill-tag">OPS</span>';
      pill.addEventListener("click", function (e) { e.stopPropagation(); toggleOps(); });
      document.body.appendChild(pill);
      updatePill();
    }

    if (!document.getElementById("bs-v5-ops-bg")) {
      var bg = document.createElement("div");
      bg.id = "bs-v5-ops-bg";
      bg.innerHTML =
        '<aside id="bs-v5-ops-drawer" role="dialog" aria-modal="false" aria-label="BlackStroke Ops Deck">' +
          '<div class="bs-p4-hdr">' +
            '<div class="bs-p4-hdr-title"><span class="bs-p4-dot"></span>OPS DECK // PHASE 4</div>' +
            '<div class="bs-p4-hdr-right">' +
              '<span class="bs-p4-kbd">ALT+O</span>' +
              '<button type="button" class="bs-p4-btn" id="bs-p4-close">ESC</button>' +
            '</div>' +
          '</div>' +
          '<div class="bs-p4-tabs">' +
            '<button type="button" class="bs-p4-tab is-active" data-p4tab="xp">XP &amp; BADGES</button>' +
            '<button type="button" class="bs-p4-tab" data-p4tab="ctf">CTF TOOLKIT</button>' +
            '<button type="button" class="bs-p4-tab" data-p4tab="notes">SCRATCHPAD</button>' +
          '</div>' +
          '<div class="bs-p4-body">' +
            '<div class="bs-p4-pane is-active" data-p4pane="xp"></div>' +
            '<div class="bs-p4-pane" data-p4pane="ctf"></div>' +
            '<div class="bs-p4-pane" data-p4pane="notes"></div>' +
          '</div>' +
        '</aside>';
      document.body.appendChild(bg);

      bg.addEventListener("click", function (e) { if (e.target === bg) closeOps(); });
      document.getElementById("bs-p4-close").addEventListener("click", closeOps);
      bg.querySelectorAll("[data-p4tab]").forEach(function (b) {
        b.addEventListener("click", function () { switchTab(b.getAttribute("data-p4tab")); sfx("key"); });
      });

      buildToolPane(bg.querySelector('.bs-p4-pane[data-p4pane="ctf"]'));
      renderXpTab();
      renderNotesTab();
    }
  }

  /* ---------- Passive Event Hooks & Hotkeys ---------- */
  function bindHooks() {
    document.addEventListener("keydown", function (e) {
      if (e.altKey && !e.ctrlKey && !e.metaKey && e.key.toLowerCase() === "o") {
        e.preventDefault();
        toggleOps();
        return;
      }
      if (e.key === "Escape" && isOpen()) {
        e.stopPropagation();
        closeOps();
        return;
      }
      if ((e.key === "`" || e.key === "~") && !sessState.shell) {
        var tag = (e.target && e.target.tagName) || "";
        if (tag !== "INPUT" && tag !== "TEXTAREA") {
          sessState.shell = true;
          ssSet(SESS_KEY, sessState);
          unlockBadge("shell_ops", false);
        }
      }
    }, true);

    document.addEventListener("click", function (e) {
      if (!e.target || !e.target.closest) return;
      if (e.target.closest(".bs-v4-roster, .bs-v4-ctf")) {
        unlockBadge("intel_read", false);
        awardXp(10, "Intel file reviewed", "intel_sess_" + todayStr(), true);
      } else if (e.target.closest("#bs-cmp-open")) {
        unlockBadge("vs_match", false);
      } else if (e.target.closest(".mini-tool-btn")) {
        var now = Date.now();
        if (sessState.compXp < 50 && now - sessState.lastCompTs > 15000) {
          sessState.lastCompTs = now;
          sessState.compXp += 10;
          ssSet(SESS_KEY, sessState);
          unlockBadge("code_forge", false);
          awardXp(10, "Compiler workbench action", null, false);
        }
      }
    }, true);

    window.addEventListener("storage", function (e) {
      if (e.key === XP_KEY && e.newValue) {
        try { xpState = Object.assign(defaultXp(), JSON.parse(e.newValue)); } catch (err) {}
        updatePill();
        if (activeTab === "xp" && isOpen()) renderXpTab();
      }
      if (e.key === NOTES_KEY && e.newValue) {
        try {
          notesState = JSON.parse(e.newValue);
          var ta = document.getElementById("bs-p4-note-area");
          if (activeTab === "notes" && isOpen() && document.activeElement !== ta) {
            renderNotesTab();
          }
        } catch (err) {}
      }
    });
  }

  /* ---------- Terminal Commands (with retry until BS5.term ready) ---------- */
  var termTries = 0;
  function registerTerm() {
    var b = bus();
    if (!b || !b.term || typeof b.term.registerCmd !== "function") {
      if (termTries < 30) { termTries++; setTimeout(registerTerm, 150); }
      return;
    }

    b.term.registerCmd("ops", "Open Phase 4 Ops Deck: ops [xp|ctf|notes|badges]", function (args) {
      var sub = (args[0] || "xp").toLowerCase();
      var tab = (sub === "ctf" || sub === "notes") ? sub : "xp";
      b.term.close();
      openOps(tab);
    });

    b.term.registerCmd("xp", "Show level, rank, XP progress & streak", function () {
      var info = calcLevel(xpState.xp);
      var barLen = 18;
      var filled = Math.round((info.pct / 100) * barLen);
      var bar = "#".repeat(filled) + "-".repeat(barLen - filled);
      b.term.print("=== OPERATOR PROGRESSION ===", "t-hi");
      b.term.print("  Level " + info.lvl + "  [" + info.rank + "]", "t-accent");
      b.term.print("  XP      : [" + bar + "] " + info.curXp + "/" + info.ceil + " (" + info.pct + "%)", "t-ok");
      b.term.print("  Streak  : " + (xpState.streak || 1) + "d  |  Badges: " + Object.keys(xpState.badges).length + "/" + BADGES.length, "t-info");
    });

    b.term.registerCmd("badges", "List all 12 Phase 4 badges", function () {
      b.term.print("=== PHASE 4 BADGES ===", "t-hi");
      BADGES.forEach(function (bg) {
        var got = !!xpState.badges[bg.id];
        b.term.print("  [" + (got ? "X" : " ") + "] " + bg.title + " - " + bg.desc, got ? "t-ok" : "t-muted");
      });
    });

    b.term.registerCmd("streak", "Show daily check-in streak", function () {
      b.term.print("Daily streak: " + (xpState.streak || 1) + " day(s)  (last check-in: " + (xpState.lastDay || todayStr()) + ")", "t-accent");
    });

    b.term.registerCmd("ctf", "Offline CTF CLI: ctf <b64e|b64d|hexe|hexd|urle|urld|rot13|rot|brute|rev|sha256|id|jwt> <data>", function (args) {
      var cmd = (args[0] || "").toLowerCase();
      var rest = args.slice(1).join(" ");
      if (!cmd || !rest) {
        b.term.print("Usage: ctf <b64e|b64d|hexe|hexd|urle|urld|rot13|rot <n>|brute|rev|sha256|id|jwt> <input>", "t-warn");
        return;
      }
      try {
        if (cmd === "b64e") { b.term.print(b64Encode(rest), "t-ok"); recordToolXp("b64"); }
        else if (cmd === "b64d") { b.term.print(b64Decode(rest), "t-ok"); recordToolXp("b64"); }
        else if (cmd === "hexe") { b.term.print(hexEncode(rest), "t-ok"); recordToolXp("hex"); }
        else if (cmd === "hexd") { b.term.print(hexDecode(rest), "t-ok"); recordToolXp("hex"); }
        else if (cmd === "urle") { b.term.print(encodeURIComponent(rest), "t-ok"); recordToolXp("url"); }
        else if (cmd === "urld") { b.term.print(decodeURIComponent(rest.replace(/\+/g, " ")), "t-ok"); recordToolXp("url"); }
        else if (cmd === "rot13") { b.term.print(rotShift(rest, 13), "t-ok"); recordToolXp("rot"); }
        else if (cmd === "rot") {
          var sh = parseInt(args[1], 10);
          var body = args.slice(2).join(" ");
          if (isNaN(sh) || !body) { b.term.print("Usage: ctf rot <shift> <text>", "t-warn"); return; }
          b.term.print(rotShift(body, sh), "t-ok"); recordToolXp("rot");
        } else if (cmd === "brute") {
          for (var i = 0; i < 26; i++) b.term.print(("0" + i).slice(-2) + ": " + rotShift(rest, i), "t-info");
          recordToolXp("rot");
        } else if (cmd === "rev") { b.term.print(rest.split("").reverse().join(""), "t-ok"); }
        else if (cmd === "sha256") { b.term.print(sha256Hex(rest), "t-ok"); recordToolXp("hash"); }
        else if (cmd === "id") {
          var inf = analyzeString(rest);
          b.term.print("Len: " + inf.trimLen + " | Entropy: " + inf.entropy + " bits/char", "t-info");
          inf.matches.forEach(function (m) { b.term.print("  -> " + m, "t-accent"); });
          recordToolXp("hash");
        } else if (cmd === "jwt") {
          var jw = decodeJwt(rest);
          b.term.print(jw.out, "t-ok");
          b.term.print(jw.meta, "t-info");
          recordToolXp("jwt");
        } else {
          b.term.print("Unknown ctf subcommand: " + cmd, "t-err");
        }
      } catch (e) {
        b.term.print("ERROR: " + (e && e.message ? e.message : String(e)), "t-err");
      }
    });

    b.term.registerCmd("note", "Scratchpad CLI: note [list|show|add <text>|clear]", function (args) {
      var sub = (args[0] || "show").toLowerCase();
      var note = getActiveNote();
      if (sub === "list") {
        b.term.print("=== SCRATCHPAD NOTES ===", "t-hi");
        notesState.items.forEach(function (n) {
          b.term.print("  " + (n.id === note.id ? "* " : "  ") + n.title + " (" + n.text.length + " chars)", n.id === note.id ? "t-accent" : "t-muted");
        });
      } else if (sub === "add") {
        var txt = args.slice(1).join(" ");
        if (!txt) { b.term.print("Usage: note add <text>", "t-warn"); return; }
        appendToActiveNote(txt);
        b.term.print("Appended to [" + note.title + "].", "t-ok");
      } else if (sub === "clear") {
        note.text = "";
        note.updated = timeNow();
        saveNotes(false);
        if (activeTab === "notes" && isOpen()) renderNotesTab();
        b.term.print("Cleared [" + note.title + "].", "t-warn");
      } else {
        b.term.print("=== " + note.title + " ===", "t-hi");
        b.term.print(note.text || "(empty)", "t-info");
      }
    });
  }

  function registerApi() {
    window.BS5 = window.BS5 || {};
    window.BS5.modules = window.BS5.modules || {};
    window.BS5.modules.p4 = true;
    window.BS5.ops = {
      open: openOps,
      close: closeOps,
      toggle: toggleOps,
      awardXp: awardXp,
      unlockBadge: unlockBadge,
      getXp: function () { return JSON.parse(JSON.stringify(xpState)); },
      getNotes: function () { return JSON.parse(JSON.stringify(notesState)); },
      sha256: sha256Hex,
      analyze: analyzeString
    };
  }

  function init() {
    runBootXpChecks();
    ensureUi();
    bindHooks();
    registerTerm();
    registerApi();
    setTimeout(function () {
      void 0; /* boot toast muted */
    }, 2950);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { setTimeout(init, 100); });
  } else {
    setTimeout(init, 100);
  }
})();