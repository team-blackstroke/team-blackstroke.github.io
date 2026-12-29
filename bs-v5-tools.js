/* ==========================================================================
   BLACK STROKE v5 — PINPOINT CTF AUTO-DECODER (MAX 15 LAYERS)
   Beam 32 · 5s cap · Base58 <=200 chars · pure-JS decoders · zero false flags.
   ========================================================================== */
(function () {
  "use strict";

  var MAX_LAYERS_CAP = 15;
  var B32_ALPH = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  var B58_ALPH = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
  var FLAG_RX  = /(?:^|\s)((?:BS|BLACKSTROKE|FLAG|flag|CTF|ctf|picoCTF|PICOCTF|HTB|htb|THM|thm|TRYHACKME|CYBER|SECLEAF|NCA|GCC|DUCTF|DEFCON|UACTF)\{[A-Za-z0-9_@!$%^&*().:\-+=\/?~`#]{5,120}\})(?:\s|$)/;

  var MORSE_MAP = {
    ".-":"A","-...":"B","-.-.":"C","-..":"D",".":"E","..-.":"F","--.":"G","....":"H",
    "..":"I",".---":"J","-.-":"K",".-..":"L","--":"M","-.":"N","---":"O",".--.":"P",
    "--.-":"Q",".-.":"R","...":"S","-":"T","..-":"U","...-":"V",".--":"W","-..-":"X",
    "-.--":"Y","--..":"Z","-----":"0",".----":"1","..---":"2","...--":"3","....-":"4",
    ".....":"5","-....":"6","--...":"7","---..":"8","----.":"9","..--.-":"_",".-.-.-":".",
    "--..--":",","-.-.--":"!","..--..":"?","-....-":"-","-..-.":"/","-.--.":"(","-.--.-":")",
    "---...":":","-.-.-.":";","-...-":"=",".-.-.":"+",".--.-.":"@"
  };
  var HTML_NAMED = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", lbrace: "{", rbrace: "}", lcub: "{", rcub: "}", lowbar: "_" };

  function toBytes(str) { return new TextEncoder().encode(str); }
  function fromBytes(bytes) { return new TextDecoder("utf-8", { fatal: false }).decode(bytes); }

  function printableRatio(s) {
    if (!s.length) return 0;
    var ok = 0;
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      if ((c >= 32 && c <= 126) || c === 9 || c === 10 || c === 13) ok++;
    }
    return ok / s.length;
  }
  function isCleanText(s) {
    if (!s || s.length < 2) return false;
    if (s.indexOf("\uFFFD") !== -1) return false;
    return printableRatio(s) >= 0.94;
  }

  /* ---------- Strict Decoders & Encoders ---------- */
  function encBase64(s) {
    var bytes = toBytes(s);
    var bin = "";
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }
  function decBase64(s) {
    var c = s.trim().replace(/\s+/g, "");
    if (c.length < 4 || c.length % 4 !== 0) return null;
    if (!/^[A-Za-z0-9+/]+={0,2}$/.test(c)) return null;
    if (/^[0-9]+$/.test(c)) return null;
    try {
      var bin = atob(c);
      var bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      var out = fromBytes(bytes);
      return (isCleanText(out) && out !== c) ? out : null;
    } catch (e) { return null; }
  }
  function decBase64Url(s) {
    var c = s.trim().replace(/\s+/g, "");
    if (c.length < 4 || !/[-_]/.test(c)) return null;
    if (!/^[A-Za-z0-9_-]+={0,2}$/.test(c)) return null;
    var std = c.replace(/-/g, "+").replace(/_/g, "/");
    while (std.length % 4) std += "=";
    return decBase64(std);
  }
  function encBase32(s) {
    var bytes = toBytes(s);
    var bits = "";
    for (var i = 0; i < bytes.length; i++) bits += ("00000000" + bytes[i].toString(2)).slice(-8);
    while (bits.length % 5 !== 0) bits += "0";
    var out = "";
    for (var j = 0; j < bits.length; j += 5) out += B32_ALPH[parseInt(bits.slice(j, j + 5), 2)];
    while (out.length % 8 !== 0) out += "=";
    return out;
  }
  function decBase32(s) {
    var c = s.trim().replace(/\s+/g, "").toUpperCase();
    if (c.length < 8 || c.length % 8 !== 0) return null;
    if (!/^[A-Z2-7]+={0,6}$/.test(c)) return null;
    var bits = "";
    for (var i = 0; i < c.length; i++) {
      if (c[i] === "=") break;
      var idx = B32_ALPH.indexOf(c[i]);
      if (idx < 0) return null;
      bits += ("00000" + idx.toString(2)).slice(-5);
    }
    var bytes = [];
    for (var j = 0; j + 8 <= bits.length; j += 8) bytes.push(parseInt(bits.slice(j, j + 8), 2));
    var out = fromBytes(new Uint8Array(bytes));
    return (isCleanText(out) && out !== c) ? out : null;
  }
  function decBase58(s) {
    var c = s.trim();
    if (c.length < 6 || c.length > 200 || !/^[1-9A-HJ-NP-Za-km-z]+$/.test(c)) return null;
    var bytes = [0];
    for (var i = 0; i < c.length; i++) {
      var val = B58_ALPH.indexOf(c[i]);
      if (val < 0) return null;
      var carry = val;
      for (var j = 0; j < bytes.length; j++) {
        carry += bytes[j] * 58;
        bytes[j] = carry & 0xff;
        carry >>= 8;
      }
      while (carry > 0) { bytes.push(carry & 0xff); carry >>= 8; }
    }
    for (var k = 0; k < c.length && c[k] === "1"; k++) bytes.push(0);
    var out = fromBytes(new Uint8Array(bytes.reverse()));
    return (isCleanText(out) && out !== c) ? out : null;
  }
  function encHex(s) {
    var bytes = toBytes(s);
    var out = [];
    for (var i = 0; i < bytes.length; i++) out.push(("0" + bytes[i].toString(16)).slice(-2));
    return out.join("");
  }
  function decHex(s) {
    var c = s.trim();
    if (c.length < 6) return null;
    var stripped = c.replace(/0x/gi, "").replace(/[\s:,\-]/g, "");
    if (stripped.length < 6 || stripped.length % 2 !== 0) return null;
    if (!/^[0-9a-fA-F]+$/.test(stripped)) return null;
    if (/^[0-9]+$/.test(stripped) && stripped.length < 10) return null;
    var bytes = new Uint8Array(stripped.length / 2);
    for (var i = 0; i < bytes.length; i++) bytes[i] = parseInt(stripped.substr(i * 2, 2), 16);
    var out = fromBytes(bytes);
    return (isCleanText(out) && out !== c) ? out : null;
  }
  function decBinary(s) {
    var c = s.trim();
    if (!/^[01\s,_-]+$/.test(c)) return null;
    var flat = c.replace(/[\s,_-]+/g, "");
    if (flat.length < 16 || flat.length % 8 !== 0) return null;
    var bytes = new Uint8Array(flat.length / 8);
    for (var i = 0; i < bytes.length; i++) bytes[i] = parseInt(flat.substr(i * 8, 8), 2);
    var out = fromBytes(bytes);
    return isCleanText(out) ? out : null;
  }
  function decOctal(s) {
    var tokens = s.trim().split(/\s+/).filter(Boolean);
    if (tokens.length < 3) return null;
    var bytes = [];
    for (var i = 0; i < tokens.length; i++) {
      if (!/^[0-3]?[0-7]{2}$/.test(tokens[i])) return null;
      var v = parseInt(tokens[i], 8);
      if (v > 127) return null;
      bytes.push(v);
    }
    var out = fromBytes(new Uint8Array(bytes));
    return isCleanText(out) ? out : null;
  }
  function decDecimal(s) {
    var tokens = s.trim().split(/[\s,]+/).filter(Boolean);
    if (tokens.length < 4) return null;
    var bytes = [];
    for (var i = 0; i < tokens.length; i++) {
      if (!/^\d{2,3}$/.test(tokens[i])) return null;
      var v = parseInt(tokens[i], 10);
      if (v < 9 || v > 126) return null;
      bytes.push(v);
    }
    var out = fromBytes(new Uint8Array(bytes));
    return isCleanText(out) ? out : null;
  }
  function decUrl(s) {
    if (!/%[0-9a-fA-F]{2}/.test(s)) return null;
    try {
      var out = decodeURIComponent(s.replace(/\+/g, " "));
      return (out !== s && isCleanText(out)) ? out : null;
    } catch (e) { return null; }
  }
  function decHtmlEntities(s) {
    if (!/&(?:#\d+|#x[0-9a-fA-F]+|[a-zA-Z]+);/.test(s)) return null;
    var out = s.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g, function (m, body) {
      if (body.charAt(0) === "#") {
        var code = (body.charAt(1) === "x" || body.charAt(1) === "X")
          ? parseInt(body.slice(2), 16)
          : parseInt(body.slice(1), 10);
        if (!isNaN(code) && code >= 9 && code <= 126) return String.fromCharCode(code);
        return m;
      }
      var k = body.toLowerCase();
      return Object.prototype.hasOwnProperty.call(HTML_NAMED, k) ? HTML_NAMED[k] : m;
    });
    return (out !== s && isCleanText(out)) ? out : null;
  }
  function rotN(s, n) {
    var shift = ((n % 26) + 26) % 26;
    return s.replace(/[a-zA-Z]/g, function (ch) {
      var c = ch.charCodeAt(0);
      var b = c >= 97 ? 97 : 65;
      return String.fromCharCode(((c - b + shift) % 26) + b);
    });
  }
  function rot47(s) {
    return s.replace(/[!-~]/g, function (ch) {
      return String.fromCharCode(33 + ((ch.charCodeAt(0) + 14) % 94));
    });
  }
  function atbash(s) {
    return s.replace(/[a-zA-Z]/g, function (ch) {
      var c = ch.charCodeAt(0);
      return String.fromCharCode(c >= 97 ? (219 - c) : (155 - c));
    });
  }
  function decMorse(s) {
    var c = s.trim();
    if (!/^[.\-\s\/|]+$/.test(c) || c.indexOf(".") === -1) return null;
    var tokens = c.split(/\s+/);
    var out = "";
    for (var i = 0; i < tokens.length; i++) {
      var t = tokens[i];
      if (t === "/" || t === "|") out += " ";
      else if (MORSE_MAP[t]) out += MORSE_MAP[t];
      else return null;
    }
    return out.length >= 2 ? out : null;
  }

  function hasFastDecode(s) {
    return !!(
      FLAG_RX.test(s) ||
      decBase64(s) ||
      decBase64Url(s) ||
      decBase32(s) ||
      decHex(s) ||
      decBinary(s) ||
      decOctal(s) ||
      decDecimal(s) ||
      decUrl(s) ||
      decHtmlEntities(s) ||
      decMorse(s)
    );
  }

  // One-step symmetric lookahead catches stacked chains like Hex -> ROT13 -> Reverse
  function looksPromisingDeep(s) {
    if (hasFastDecode(s) || /[\{\}]/.test(s)) return true;
    var r13 = rotN(s, 13);
    if (r13 !== s && hasFastDecode(r13)) return true;
    var rev = s.split("").reverse().join("");
    if (rev !== s && hasFastDecode(rev)) return true;
    var atb = atbash(s);
    if (atb !== s && hasFastDecode(atb)) return true;
    return false;
  }

  function scoreText(s, depth) {
    var match = s.match(FLAG_RX);
    if (match) return { score: 1000000 - depth * 10, flag: match[1] };
    var t = s.trim();
    var sc = 0;
    if (/[A-Za-z0-9]\{[^}\s]{3,}\}/.test(s)) sc += 500;
    if (decBase64(t) || decBase64Url(t)) sc += 320;
    else if (decBase32(t)) sc += 300;
    else if (decHex(t)) sc += 290;
    else if (decBinary(t) || decOctal(t) || decDecimal(t)) sc += 270;
    else if (decUrl(t) || decHtmlEntities(t) || decMorse(t)) sc += 260;
    else if (looksPromisingDeep(t)) sc += 170;
    sc += Math.max(0, 120 - depth * 3);
    return { score: sc, flag: null };
  }

  /* ---------- Strict Beam Search (max 15 layers, beam 32, 5000ms cap) ---------- */
  function runAutoDecode(rawInput, opts) {
    var maxDepth = Math.max(1, Math.min(MAX_LAYERS_CAP, (opts && opts.maxDepth) || MAX_LAYERS_CAP));
    var beamWidth = 32;
    var timeLimitMs = 5000;
    var allowRot = !(opts && opts.allowRot === false);
    var startTime = performance.now();

    var input = rawInput.trim();
    if (!input) return { ok: false, reason: "Empty input.", bestText: "", steps: [], depth: 0, explored: 0, ms: 0 };

    var visited = new Set();
    visited.add(input);

    var initialScore = scoreText(input, 0);
    if (initialScore.flag) {
      return {
        ok: true,
        flag: initialScore.flag,
        bestText: input,
        steps: [],
        depth: 0,
        explored: 1,
        ms: Math.round(performance.now() - startTime)
      };
    }

    var frontier = [{ text: input, steps: [], score: initialScore.score }];
    var best = frontier[0];
    var winner = null;
    var explored = 1;

    function getTransforms(txt) {
      var out = [];
      var r;
      if ((r = decBase64(txt))) out.push({ op: "Base64", val: r });
      if ((r = decBase64Url(txt))) out.push({ op: "Base64URL", val: r });
      if ((r = decBase32(txt))) out.push({ op: "Base32", val: r });
      if ((r = decBase58(txt))) out.push({ op: "Base58", val: r });
      if ((r = decHex(txt))) out.push({ op: "Hex", val: r });
      if ((r = decBinary(txt))) out.push({ op: "Binary", val: r });
      if ((r = decOctal(txt))) out.push({ op: "Octal", val: r });
      if ((r = decDecimal(txt))) out.push({ op: "Decimal ASCII", val: r });
      if ((r = decUrl(txt))) out.push({ op: "URL Decode", val: r });
      if ((r = decHtmlEntities(txt))) out.push({ op: "HTML Entity", val: r });
      if ((r = decMorse(txt))) out.push({ op: "Morse", val: r });

      if (allowRot && txt.length <= 20000) {
        var rev = txt.split("").reverse().join("");
        if (rev !== txt && (looksPromisingDeep(rev) || /^={1,2}/.test(txt))) {
          out.push({ op: "Reverse", val: rev });
        }
        var r13 = rotN(txt, 13);
        if (r13 !== txt && looksPromisingDeep(r13)) {
          out.push({ op: "ROT13", val: r13 });
        }
        var r47 = rot47(txt);
        if (r47 !== txt && FLAG_RX.test(r47)) {
          out.push({ op: "ROT47", val: r47 });
        }
        var atb = atbash(txt);
        if (atb !== txt && looksPromisingDeep(atb)) {
          out.push({ op: "Atbash", val: atb });
        }
      }
      return out;
    }

    for (var depth = 1; depth <= maxDepth; depth++) {
      if (performance.now() - startTime > timeLimitMs) break;
      var nextFrontier = [];

      for (var i = 0; i < frontier.length; i++) {
        if (performance.now() - startTime > timeLimitMs) break;
        var node = frontier[i];
        var moves = getTransforms(node.text);

        for (var j = 0; j < moves.length; j++) {
          var mv = moves[j];
          if (visited.has(mv.val)) continue;
          visited.add(mv.val);
          explored++;

          var sc = scoreText(mv.val, depth);
          var child = {
            text: mv.val,
            steps: node.steps.concat([{ layer: depth, op: mv.op, val: mv.val, isFlag: !!sc.flag }]),
            score: sc.score,
            flag: sc.flag
          };

          if (sc.flag) { winner = child; break; }
          if (child.score > best.score) best = child;
          nextFrontier.push(child);
        }
        if (winner) break;
      }

      if (winner || !nextFrontier.length) break;
      nextFrontier.sort(function (a, b) { return b.score - a.score; });
      frontier = nextFrontier.slice(0, beamWidth);
    }

    var finalNode = winner || best;
    return {
      ok: !!winner,
      flag: winner ? winner.flag : null,
      bestText: finalNode.text,
      steps: finalNode.steps,
      depth: finalNode.steps.length,
      explored: explored,
      ms: Math.round(performance.now() - startTime)
    };
  }

  /* ---------- Proof-Test Generator (exact N non-canceling layers, <=15) ---------- */
  function generateDemo(layers) {
    var target = Math.max(1, Math.min(MAX_LAYERS_CAP, layers || 15));
    var flag = "BS{PINPOINT_" + target + "_L4Y3RS_CL34N}";
    var cur = flag;
    var pool = ["b64", "hex", "b32", "rot13", "rev", "url"];
    var symUsed = { rot13: false, rev: false };
    var applied = 0;
    var guard = 0;

    while (applied < target && guard < target * 12) {
      guard++;
      var pick = pool[Math.floor(Math.random() * pool.length)];
      if ((pick === "rot13" || pick === "rev") && symUsed[pick]) continue;
      if ((pick === "hex" || pick === "b32") && cur.length > 550) continue;
      if (pick === "b64" && cur.length > 2600 && (applied < target - 1)) continue;

      var next = cur;
      if (pick === "b64") next = encBase64(cur);
      else if (pick === "hex") next = encHex(cur);
      else if (pick === "b32") next = encBase32(cur);
      else if (pick === "rot13") next = rotN(cur, 13);
      else if (pick === "rev") next = cur.split("").reverse().join("");
      else if (pick === "url") next = encodeURIComponent(cur);

      if (next === cur) continue;
      cur = next;
      if (pick === "rot13" || pick === "rev") {
        symUsed[pick] = true;
      } else {
        symUsed.rot13 = false;
        symUsed.rev = false;
      }
      applied++;
    }
    return { flag: flag, payload: cur };
  }

  function escHtml(s) {
    return String(s || "").replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }

  function renderResult(res) {
    var resCard = document.getElementById("bs-t-res-card");
    var flagOut = document.getElementById("bs-t-flag-out");
    var stFlag  = document.getElementById("bs-t-st-status");
    var stDepth = document.getElementById("bs-t-st-depth");
    var stNodes = document.getElementById("bs-t-st-nodes");
    var stMs    = document.getElementById("bs-t-st-ms");
    var chain   = document.getElementById("bs-t-chain");

    resCard.classList.toggle("is-winner", !!res.ok);
    stFlag.textContent  = res.ok ? "FLAG FOUND" : "BEST MATCH";
    stDepth.textContent = res.depth + " layers";
    stNodes.textContent = String(res.explored);
    stMs.textContent    = res.ms + " ms";

    if (res.ok) {
      flagOut.classList.remove("is-none");
      flagOut.textContent = res.flag;
    } else {
      flagOut.classList.add("is-none");
      flagOut.textContent = res.bestText || "No verified CTF flag found (zero false positives enforced).";
    }

    if (!res.steps || !res.steps.length) {
      chain.innerHTML = '<div class="bs-t-step"><div class="bs-t-step-val">No decoding steps required (direct match or no valid transform).</div></div>';
      return;
    }
    chain.innerHTML = res.steps.map(function (st) {
      var preview = st.val.length > 260 ? (st.val.slice(0, 260) + " ... (" + st.val.length + " chars)") : st.val;
      return '<div class="bs-t-step' + (st.isFlag ? ' is-flag' : '') + '">' +
               '<div class="bs-t-step-hdr"><span>LAYER ' + st.layer + ' &rarr; ' + escHtml(st.op) + '</span><span>' + (st.isFlag ? 'FLAG' : (st.val.length + ' chars')) + '</span></div>' +
               '<div class="bs-t-step-val">' + escHtml(preview) + '</div>' +
             '</div>';
    }).join("");
  }

  function init() {
    var inp = document.getElementById("bs-t-input");
    if (!inp) return;

    document.getElementById("bs-t-decode").addEventListener("click", function () {
      var maxD = Math.min(MAX_LAYERS_CAP, parseInt(document.getElementById("bs-t-depth").value, 10) || MAX_LAYERS_CAP);
      var allowRot = document.getElementById("bs-t-rot").checked;
      renderResult(runAutoDecode(inp.value, { maxDepth: maxD, allowRot: allowRot }));
    });

    document.getElementById("bs-t-clear").addEventListener("click", function () {
      inp.value = "";
      document.getElementById("bs-t-res-card").classList.remove("is-winner");
      document.getElementById("bs-t-flag-out").className = "bs-t-flag-out is-none";
      document.getElementById("bs-t-flag-out").textContent = "Paste an encoded string and click AUTO-DECODE.";
      document.getElementById("bs-t-st-status").textContent = "IDLE";
      document.getElementById("bs-t-st-depth").textContent = "0 layers";
      document.getElementById("bs-t-st-nodes").textContent = "0";
      document.getElementById("bs-t-st-ms").textContent = "0 ms";
      document.getElementById("bs-t-chain").innerHTML = "";
    });

    var copyBtn = document.getElementById("bs-t-copy");
    copyBtn.addEventListener("click", function () {
      var txt = document.getElementById("bs-t-flag-out").textContent;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).catch(function () {});
      }
      var old = copyBtn.textContent;
      copyBtn.textContent = "COPIED!";
      setTimeout(function () { copyBtn.textContent = old; }, 1200);
    });

    document.querySelectorAll("[data-demo-layers]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var n = Math.min(MAX_LAYERS_CAP, parseInt(btn.getAttribute("data-demo-layers"), 10) || 15);
        var d = generateDemo(n);
        inp.value = d.payload;
        renderResult(runAutoDecode(d.payload, { maxDepth: MAX_LAYERS_CAP, allowRot: true }));
      });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();