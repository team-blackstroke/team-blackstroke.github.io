/* BlackStroke v5.7 - Studio Runner Hookup (Honest Preview Mode + Plug-in Worker Endpoint) */
(function () {
  "use strict";

  // Set this to your deployed Cloudflare Worker URL when ready for real server-side execution.
  // Expected JSON contract:
  //   POST { language: "cpp"|"c"|"python"|"java"|"bash"|"sql"|"javascript", code: "...", stdin: "..." }
  //   RESP { stdout: "...", stderr: "...", exitCode: 0 }
  var WORKER_URL = "";

  function injectCss() {
    if (document.getElementById("bs-runner-css")) return;
    var s = document.createElement("style");
    s.id = "bs-runner-css";
    s.textContent =
      "#bs-run-pill{display:inline-flex;align-items:center;gap:5px;height:26px;padding:0 9px;border-radius:5px;" +
      "font-family:Consolas,'JetBrains Mono',ui-monospace,monospace;font-size:9.5px;font-weight:700;" +
      "letter-spacing:.06em;white-space:nowrap;flex-shrink:0;cursor:pointer;transition:all .14s ease}" +
      "#bs-run-pill.bs-sim{border:1px solid rgba(251,191,36,.45);background:rgba(251,191,36,.10);color:#fcd34d}" +
      "#bs-run-pill.bs-sim:hover{background:rgba(251,191,36,.18);border-color:#fbbf24}" +
      "#bs-run-pill.bs-live{border:1px solid rgba(34,197,94,.52);background:rgba(34,197,94,.14);color:#86efac}" +
      "#bs-run-pill.bs-live:hover{background:rgba(34,197,94,.26);border-color:#22c55e}" +
      ".bs-con-hdr-clean.bs-se-web-on #bs-run-pill{display:none!important}";
    document.head.appendChild(s);
  }

  function detectLang() {
    var b = document.getElementById("langBadge");
    var t = b ? (b.textContent || "").toLowerCase() : "";
    if (/c\+\+|cpp/.test(t)) return "cpp";
    if (/\bc\b/.test(t)) return "c";
    if (/python|\bpy\b/.test(t)) return "python";
    if (/java\b/.test(t) && !/script/.test(t)) return "java";
    if (/javascript|\bjs\b/.test(t)) return "javascript";
    if (/bash|shell|kali/.test(t)) return "bash";
    if (/sql/.test(t)) return "sql";
    return "cpp";
  }

  function findOutputEl() {
    var candidates = ["#outputArea", "#consoleOutput", "#liveOutput", "#output", ".output-body", ".console-out"];
    for (var i = 0; i < candidates.length; i++) {
      var el = document.querySelector(candidates[i]);
      if (el) return el;
    }
    var card = document.querySelector("#bs-con-toolbar");
    if (card && card.closest) {
      var c = card.closest(".card, section, article");
      if (c) {
        var pre = c.querySelector("pre, code");
        if (pre) return pre;
      }
    }
    return null;
  }

  function readStdin() {
    var s = document.querySelector("#stdinInput, #stdin, textarea[placeholder*='stdin' i]");
    return s ? (s.value || "") : "";
  }

  async function runLive(btn) {
    var ta = document.getElementById("codeInput");
    var out = findOutputEl();
    if (!ta) return;

    if (!WORKER_URL) {
      alert(
        "PREVIEW MODE (Client-Side Only)\n\n" +
        "HTML/CSS/JS inside + Web runs natively for real.\n" +
        "C, C++, Python, Java, Bash & SQL currently use a browser regex preview, " +
        "which can misparse complex calls (like binarySearch(a, 19)).\n\n" +
        "To switch to 100% real execution at $0/mo, deploy your proxy Worker and paste its URL " +
        "into WORKER_URL at the top of bs-runner.js."
      );
      return;
    }

    var old = btn.textContent;
    btn.textContent = "Running...";
    btn.disabled = true;
    try {
      var resp = await fetch(WORKER_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language: detectLang(), code: ta.value, stdin: readStdin() })
      });
      var data = await resp.json();
      var txt = "";
      if (data.stdout) txt += data.stdout;
      if (data.stderr) txt += (txt ? "\n" : "") + "[stderr]\n" + data.stderr;
      if (!txt) txt = "(no output — exit code " + (data.exitCode ?? 0) + ")";
      if (out) out.textContent = txt;
    } catch (e) {
      if (out) out.textContent = "[runner error] Could not reach WORKER_URL: " + e.message;
    } finally {
      btn.textContent = old;
      btn.disabled = false;
    }
  }

  function mount(attempt) {
    if (document.getElementById("bs-run-pill")) return;
    var left = document.getElementById("bs-con-left");
    if (!left) {
      if ((attempt || 0) < 25) setTimeout(function () { mount((attempt || 0) + 1); }, 180);
      return;
    }
    injectCss();
    var btn = document.createElement("button");
    btn.type = "button";
    btn.id = "bs-run-pill";
    if (WORKER_URL) {
      btn.className = "bs-live";
      btn.textContent = "▶ Run Live";
      btn.title = "Execute code on real backend runner (WORKER_URL)";
    } else {
      btn.className = "bs-sim";
      btn.textContent = "PREVIEW ONLY";
      btn.title = "Simulated regex preview — click for details on enabling real execution";
    }
    btn.addEventListener("click", function () { runLive(btn); });
    left.appendChild(btn);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { setTimeout(function () { mount(0); }, 250); });
  else setTimeout(function () { mount(0); }, 250);
  window.addEventListener("load", function () { setTimeout(function () { mount(0); }, 450); });
})();