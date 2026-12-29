/* BLACK STROKE v5 - Phase 3: Security Audit + Auto-Fix Diff, Interactive DSA Sandbox, Loop Tracer, Bug Hunt */
(function () {
  "use strict";

  function isCompilerPage() {
    return /(?:^|[\\/])compiler\.html$/i.test(location.pathname || "") || /live compiler/i.test(document.title || "");
  }
  if (!isCompilerPage()) return;

  var QUIZ_KEY = "bs_p3_quiz_v1";
  var scanTimer = null;
  var activeTab = "audit";
  var activeDsa = "stack";
  var activeQuizCat = "ALL";
  var lastFindings = [];
  var lastSnapshot = null;
  var lastPatchInfo = null;
  var traceFrames = [];
  var traceIdx = 0;
  var tracePlayTimer = null;
  var graphPlayTimer = null;

  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function safeJson(s, fb) { try { return s ? JSON.parse(s) : fb; } catch (e) { return fb; } }
  function escHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  /* ---------- Editor Bridge ---------- */
  function getCodeMirror() {
    var els = document.querySelectorAll(".CodeMirror");
    for (var i = 0; i < els.length; i++) {
      if (els[i].CodeMirror) return els[i].CodeMirror;
    }
    return null;
  }

  function findLargestTextarea() {
    var tas = document.querySelectorAll("textarea");
    var best = null, bestArea = 0;
    for (var i = 0; i < tas.length; i++) {
      var ta = tas[i];
      if (ta.closest && ta.closest("[data-bs-p3]")) continue;
      var r = ta.getBoundingClientRect();
      var area = r.width * r.height;
      if (area > bestArea) { bestArea = area; best = ta; }
    }
    return best;
  }

  function getEditorValue() {
    var cm = getCodeMirror();
    if (cm && typeof cm.getValue === "function") return cm.getValue();
    var ta = findLargestTextarea();
    return ta ? ta.value : "";
  }

  function setEditorValue(code) {
    var cm = getCodeMirror();
    if (cm && typeof cm.setValue === "function") {
      cm.setValue(code);
      return true;
    }
    var ta = findLargestTextarea();
    if (ta) {
      ta.value = code;
      ta.dispatchEvent(new Event("input", { bubbles: true }));
      ta.dispatchEvent(new Event("change", { bubbles: true }));
      return true;
    }
    return false;
  }

  function detectLang(code) {
    var sel = document.getElementById("bs-p3-lang");
    if (sel && sel.value && sel.value !== "auto") return sel.value;
    var activeBtns = document.querySelectorAll("button[aria-pressed='true'], button.active, [role='tab'][aria-selected='true']");
    for (var i = 0; i < activeBtns.length; i++) {
      var bt = (activeBtns[i].textContent || "").trim().toLowerCase();
      if (bt === "python" || bt === "py") return "python";
      if (bt === "javascript" || bt === "js") return "js";
      if (bt === "c++") return "cpp";
      if (bt === "c") return "c";
    }
    var s = String(code || "");
    if (/\b(?:std::|cout|cin|iostream|vector<|priority_queue)\b/.test(s)) return "cpp";
    if (/#include\s*<stdio|#include\s*<string|\b(?:gets|strcpy|strcat|sprintf|printf|scanf)\s*\(/.test(s)) return "c";
    if (/(?:^|\n)\s*(?:def\s+\w+|import\s+\w+|from\s+\w+\s+import|elif\b|print\s*\()/.test(s)) return "python";
    if (/\b(?:function\s+\w+|const\s+\w+\s*=|let\s+\w+\s*=|console\.log|document\.write|\.innerHTML)\b/.test(s)) return "js";
    return "cpp";
  }

  /* ---------- Styles ---------- */
  function injectStyles() {
    if (document.getElementById("bs-p3-style")) return;
    var st = document.createElement("style");
    st.id = "bs-p3-style";
    st.textContent =
      "[data-bs-p3]{box-sizing:border-box;font-family:Consolas,'JetBrains Mono',ui-monospace,monospace;}" +
      "#bs-p3-strip{margin:10px 16px 6px 16px;padding:8px 12px;border:1px solid rgba(34,211,238,.28);border-radius:10px;background:rgba(9,16,24,.92);display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;position:relative;z-index:12;}" +
      "#bs-p3-strip-lbl{font-size:11px;letter-spacing:.08em;color:#89b8c4;font-weight:700;}" +
      ".bs-p3-nav{display:flex;flex-wrap:wrap;gap:6px;align-items:center;}" +
      "#bs-p3-dock{margin:18px 16px 118px 16px;border:1px solid rgba(0,255,156,.28);border-radius:12px;background:linear-gradient(155deg,rgba(8,14,22,.96),rgba(11,19,28,.96));color:#e2f6f0;box-shadow:0 12px 36px rgba(0,0,0,.45);overflow:hidden;position:relative;z-index:10;}" +
      ".bs-p3-hdr{padding:10px 14px;border-bottom:1px solid rgba(255,255,255,.1);display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;background:rgba(0,0,0,.22);}" +
      ".bs-p3-tabs{display:flex;flex-wrap:wrap;gap:6px;align-items:center;}" +
      ".bs-p3-tab{appearance:none;cursor:pointer;padding:6px 11px;border-radius:8px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.04);color:#9bb8c4;font-size:11px;font-weight:700;letter-spacing:.06em;font-family:inherit;}" +
      ".bs-p3-tab:hover{border-color:#22d3ee;color:#e6fbff;}" +
      ".bs-p3-tab.active{border-color:#00ff9c;background:rgba(0,255,156,.15);color:#00ff9c;}" +
      ".bs-p3-btn{appearance:none;cursor:pointer;padding:5px 10px;border-radius:7px;border:1px solid rgba(34,211,238,.38);background:rgba(14,28,38,.92);color:#ccf0f8;font-size:11px;font-weight:600;font-family:inherit;letter-spacing:.04em;}" +
      ".bs-p3-btn:hover{border-color:#22d3ee;background:rgba(34,211,238,.16);}" +
      ".bs-p3-btn.em{border-color:rgba(0,255,156,.46);color:#9affd7;}" +
      ".bs-p3-btn.em:hover{border-color:#00ff9c;background:rgba(0,255,156,.16);}" +
      ".bs-p3-btn.cr{border-color:rgba(251,113,133,.5);color:#fecdd3;}" +
      ".bs-p3-btn.cr:hover{border-color:#fb7185;background:rgba(251,113,133,.18);}" +
      ".bs-p3-btn.gd{border-color:rgba(251,191,36,.5);color:#fde68a;}" +
      ".bs-p3-btn.active{border-color:#00ff9c;background:rgba(0,255,156,.16);color:#00ff9c;}" +
      ".bs-p3-btn:disabled{opacity:.4;cursor:not-allowed;}" +
      ".bs-p3-body{padding:14px;}" +
      ".bs-p3-pane{display:none;}.bs-p3-pane.active{display:block;}" +
      ".bs-p3-sel,.bs-p3-inp,.bs-p3-ta{padding:5px 8px;border-radius:6px;border:1px solid rgba(255,255,255,.18);background:#060b10;color:#e6f6f2;font-size:11px;font-family:inherit;outline:none;}" +
      ".bs-p3-sel:focus,.bs-p3-inp:focus,.bs-p3-ta:focus{border-color:#22d3ee;}" +
      ".bs-p3-badge{display:inline-block;padding:2px 7px;border-radius:999px;font-size:9px;font-weight:700;letter-spacing:.08em;}" +
      ".bs-p3-badge.HIGH{background:rgba(239,68,68,.2);color:#fca5a5;border:1px solid rgba(239,68,68,.5);}" +
      ".bs-p3-badge.MED{background:rgba(251,191,36,.18);color:#fde68a;border:1px solid rgba(251,191,36,.48);}" +
      ".bs-p3-badge.LOW{background:rgba(56,189,248,.16);color:#bae6fd;border:1px solid rgba(56,189,248,.42);}" +
      ".bs-p3-badge.OK{background:rgba(0,255,156,.15);color:#00ff9c;border:1px solid rgba(0,255,156,.45);}" +
      ".bs-p3-fcard{margin-bottom:9px;padding:10px 12px;border-radius:8px;border:1px solid rgba(255,255,255,.12);background:rgba(5,10,16,.78);}" +
      ".bs-p3-fhead{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;}" +
      ".bs-p3-fmsg{font-size:11px;color:#b2cbd4;margin:6px 0 0 0;line-height:1.45;}" +
      ".bs-p3-diff{margin-top:8px;border-radius:6px;overflow:hidden;border:1px solid rgba(255,255,255,.12);font-size:11px;}" +
      ".bs-p3-dold{background:rgba(239,68,68,.16);color:#fecaca;padding:4px 8px;white-space:pre-wrap;word-break:break-all;}" +
      ".bs-p3-dnew{background:rgba(0,255,156,.14);color:#bbf7d0;padding:4px 8px;white-space:pre-wrap;word-break:break-all;}" +
      ".bs-p3-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:10px;}" +
      ".bs-p3-grid2{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:12px;}" +
      ".bs-p3-box{padding:12px;border-radius:9px;border:1px solid rgba(255,255,255,.12);background:rgba(5,10,16,.72);}" +
      ".bs-p3-stackwrap{min-height:220px;display:flex;flex-direction:column-reverse;align-items:center;gap:5px;padding:10px;border:1px dashed rgba(34,211,238,.3);border-radius:8px;}" +
      ".bs-p3-slot{width:190px;padding:7px 10px;border-radius:6px;border:1px solid #22d3ee;background:rgba(34,211,238,.12);color:#e6fbff;display:flex;justify-content:space-between;font-size:12px;font-weight:700;}" +
      ".bs-p3-slot.top{border-color:#00ff9c;background:rgba(0,255,156,.16);color:#00ff9c;}" +
      ".bs-p3-queuewrap{min-height:90px;display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:12px;border:1px dashed rgba(34,211,238,.3);border-radius:8px;}" +
      ".bs-p3-qslot{padding:8px 12px;border-radius:6px;border:1px solid #22d3ee;background:rgba(34,211,238,.12);font-size:12px;font-weight:700;color:#fff;text-align:center;min-width:54px;}" +
      ".bs-p3-qslot.front{border-color:#00ff9c;background:rgba(0,255,156,.16);}" +
      ".bs-p3-qslot.rear{border-color:#fb7185;background:rgba(251,113,133,.16);}" +
      ".bs-p3-arr{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px;}" +
      ".bs-p3-cell{cursor:pointer;min-width:52px;padding:6px 8px;border-radius:7px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.04);text-align:center;font-size:11px;}" +
      ".bs-p3-cell.sel{border-color:#00ff9c;background:rgba(0,255,156,.18);}" +
      ".bs-p3-cell.child{border-color:#fbbf24;background:rgba(251,191,36,.16);}" +
      ".bs-p3-cell small{display:block;color:#7fa1ad;font-size:9px;}" +
      ".bs-p3-cell strong{display:block;color:#fff;font-size:14px;}" +
      ".bs-p3-code{margin:0;padding:8px;border-radius:8px;background:#05090e;border:1px solid rgba(255,255,255,.12);font-size:11px;line-height:1.6;max-height:280px;overflow:auto;}" +
      ".bs-p3-cline{display:flex;gap:10px;padding:1px 6px;border-radius:4px;white-space:pre;}" +
      ".bs-p3-cline.cur{background:rgba(0,255,156,.18);border-left:3px solid #00ff9c;}" +
      ".bs-p3-lno{color:#5e7c89;min-width:22px;text-align:right;user-select:none;}" +
      ".bs-p3-watch{width:100%;border-collapse:collapse;font-size:11px;}" +
      ".bs-p3-watch th,.bs-p3-watch td{padding:5px 8px;border-bottom:1px solid rgba(255,255,255,.08);text-align:left;}" +
      ".bs-p3-watch tr.chg td{background:rgba(0,255,156,.14);color:#bbf7d0;}" +
      ".bs-p3-opt{display:block;width:100%;text-align:left;margin:6px 0;padding:8px 10px;border-radius:7px;border:1px solid rgba(255,255,255,.16);background:rgba(10,18,26,.9);color:#d7eef4;font-size:12px;cursor:pointer;font-family:inherit;}" +
      ".bs-p3-opt:hover{border-color:#22d3ee;}" +
      ".bs-p3-opt.ok{border-color:#00ff9c;background:rgba(0,255,156,.16);color:#bbf7d0;}" +
      ".bs-p3-opt.bad{border-color:#fb7185;background:rgba(251,113,133,.18);color:#fecdd3;}" +
      ".bs-p3-pill{display:inline-block;padding:2px 7px;margin:2px;border-radius:999px;font-size:10px;border:1px solid rgba(34,211,238,.38);background:rgba(34,211,238,.12);color:#cffafe;}" +
      ".bs-p3-diagnote{margin-top:8px;padding:6px 8px;border-radius:6px;border:1px solid rgba(0,255,156,.34);background:rgba(0,255,156,.08);font-size:11px;display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;}" +
      ".bs-p3-muted{color:#83a4b0;font-size:11px;}" +
      "svg.bs-p3-svg{width:100%;height:auto;max-height:260px;background:#05090f;border:1px solid rgba(255,255,255,.1);border-radius:8px;display:block;}";
    (document.head || document.documentElement).appendChild(st);
  }

  /* ---------- Tasks 15-17: Security Diagnostics & Auto-Fix ---------- */
  function analyzeSecurity(code, lang) {
    var lines = String(code || "").split(/\r?\n/);
    var findings = [];
    var inBlock = false;
    var placeholders = /^(?:your_|changeme|example|placeholder|xxxx|test|dummy|none|null|\*{3,}|<.+>)/i;

    for (var i = 0; i < lines.length; i++) {
      var raw = lines[i];
      var trimmed = raw.trim();
      var indent = (/^(\s*)/.exec(raw) || ["", ""])[1];
      if (!trimmed) continue;

      if (lang !== "python") {
        if (inBlock) {
          if (trimmed.indexOf("*/") >= 0) inBlock = false;
          continue;
        }
        if (trimmed.indexOf("/*") === 0) {
          if (trimmed.indexOf("*/") < 0) inBlock = true;
          continue;
        }
        if (trimmed.indexOf("//") === 0) continue;
      } else {
        if (trimmed.indexOf("#") === 0) continue;
      }

      var m;

      /* C / C++ memory & format bugs (Task 15) */
      if (lang === "c" || lang === "cpp") {
        m = /\bgets\s*\(\s*([A-Za-z_]\w*)\s*\)/.exec(raw);
        if (m) {
          var gVar = m[1];
          findings.push({
            id: "gets_" + i, line: i + 1, sev: "HIGH", rule: "CWE-242: Unsafe gets()",
            msg: "gets() does not check buffer length and causes stack buffer overflows. Replace with fgets().",
            oldLine: raw, newLine: raw.replace(m[0], "fgets(" + gVar + ", sizeof(" + gVar + "), stdin)")
          });
        }
        m = /\bstrcpy\s*\(\s*([^,]+?)\s*,\s*([^)]+?)\s*\)/.exec(raw);
        if (m) {
          var sd = m[1].trim(), ss = m[2].trim();
          var repStr = "strncpy(" + sd + ", " + ss + ", sizeof(" + sd + ") - 1); " + sd + "[sizeof(" + sd + ") - 1] = '\\0'";
          findings.push({
            id: "strcpy_" + i, line: i + 1, sev: "HIGH", rule: "CWE-120: Unbounded strcpy()",
            msg: "strcpy() can overflow " + sd + " if " + ss + " is longer than the destination buffer.",
            oldLine: raw, newLine: raw.replace(m[0], repStr)
          });
        }
        m = /\bstrcat\s*\(\s*([^,]+?)\s*,\s*([^)]+?)\s*\)/.exec(raw);
        if (m) {
          var cd = m[1].trim(), cs = m[2].trim();
          findings.push({
            id: "strcat_" + i, line: i + 1, sev: "HIGH", rule: "CWE-120: Unbounded strcat()",
            msg: "strcat() appends without checking remaining buffer capacity.",
            oldLine: raw, newLine: raw.replace(m[0], "strncat(" + cd + ", " + cs + ", sizeof(" + cd + ") - strlen(" + cd + ") - 1)")
          });
        }
        m = /\bsprintf\s*\(\s*([^,]+?)\s*,/.exec(raw);
        if (m) {
          var sb = m[1].trim();
          findings.push({
            id: "sprintf_" + i, line: i + 1, sev: "HIGH", rule: "CWE-120: Unbounded sprintf()",
            msg: "sprintf() writes without a length cap. Use snprintf() with sizeof(" + sb + ").",
            oldLine: raw, newLine: raw.replace(/\bsprintf\s*\(\s*([^,]+?)\s*,/, "snprintf(" + sb + ", sizeof(" + sb + "),")
          });
        }
        m = /\bprintf\s*\(\s*([A-Za-z_]\w*)\s*\)/.exec(raw);
        if (m) {
          var pv = m[1];
          findings.push({
            id: "fmt_" + i, line: i + 1, sev: "HIGH", rule: "CWE-134: Format String Bug",
            msg: "Passing user variable '" + pv + "' directly as format string lets attackers read/write stack memory (%x, %n).",
            oldLine: raw, newLine: raw.replace(m[0], "printf(\"%s\", " + pv + ")")
          });
        }
        m = /\bfprintf\s*\(\s*([^,]+?)\s*,\s*([A-Za-z_]\w*)\s*\)/.exec(raw);
        if (m) {
          findings.push({
            id: "ffmt_" + i, line: i + 1, sev: "HIGH", rule: "CWE-134: Format String in fprintf()",
            msg: "Always pass a literal format string \"%s\" before printing variable data.",
            oldLine: raw, newLine: raw.replace(m[0], "fprintf(" + m[1].trim() + ", \"%s\", " + m[2] + ")")
          });
        }
        m = /\bscanf\s*\(\s*"(\s*%s)"/.exec(raw);
        if (m) {
          findings.push({
            id: "scanf_" + i, line: i + 1, sev: "MED", rule: "CWE-120: Unbounded scanf(\"%s\")",
            msg: "Unbounded %s overflows small char arrays. Add a max field width like %63s or use fgets().",
            oldLine: raw, newLine: raw.replace(m[0], "scanf(\"%63s\"")
          });
        }
        if (/\bsystem\s*\(/.test(raw)) {
          findings.push({
            id: "sys_" + i, line: i + 1, sev: "HIGH", rule: "CWE-78: Command Execution (system)",
            msg: "system() spawns a shell. Never concatenate user input; prefer allow-listed commands or execve()."
          });
        }
        if (/\bmktemp\s*\(/.test(raw)) {
          findings.push({
            id: "mkt_" + i, line: i + 1, sev: "MED", rule: "CWE-377: Unsafe mktemp()",
            msg: "mktemp() is vulnerable to TOCTOU race conditions. Prefer mkstemp()."
          });
        }
        if (/\brand\s*\(\s*\)/.test(raw)) {
          findings.push({
            id: "rand_" + i, line: i + 1, sev: "LOW", rule: "CWE-338: Weak PRNG rand()",
            msg: "rand() is predictable. Do not use it for tokens, OTPs, or keys."
          });
        }
        if (/\batoi\s*\(/.test(raw)) {
          findings.push({
            id: "atoi_" + i, line: i + 1, sev: "LOW", rule: "CWE-680: Unchecked atoi()",
            msg: "atoi() hides parse errors and overflows silently. Prefer strtol() with errno checks."
          });
        }
      }

      /* Python / JS dangerous sinks */
      if (lang === "python" || lang === "js") {
        if (/\beval\s*\(/.test(raw)) {
          findings.push({
            id: "eval_" + i, line: i + 1, sev: "HIGH", rule: "CWE-95: Dangerous eval()",
            msg: "eval() executes arbitrary code. Use JSON.parse() or ast.literal_eval() instead."
          });
        }
      }
      if (lang === "python") {
        if (/\bexec\s*\(/.test(raw)) {
          findings.push({ id: "exec_" + i, line: i + 1, sev: "HIGH", rule: "CWE-95: Dangerous exec()", msg: "exec() runs arbitrary Python code; avoid with any dynamic input." });
        }
        if (/pickle\.loads?\s*\(/.test(raw)) {
          findings.push({ id: "pkl_" + i, line: i + 1, sev: "HIGH", rule: "CWE-502: Unsafe Pickle Deserialization", msg: "Unpickling untrusted data gives instant RCE. Use JSON instead." });
        }
        if (/yaml\.load\s*\(/.test(raw) && !/SafeLoader/.test(raw)) {
          findings.push({
            id: "yaml_" + i, line: i + 1, sev: "HIGH", rule: "CWE-502: Unsafe yaml.load()",
            msg: "yaml.load() without SafeLoader can execute arbitrary objects.",
            oldLine: raw, newLine: raw.replace(/yaml\.load\s*\(/, "yaml.safe_load(")
          });
        }
        if (/subprocess\./.test(raw) && /shell\s*=\s*True/.test(raw)) {
          findings.push({
            id: "sh_" + i, line: i + 1, sev: "HIGH", rule: "CWE-78: subprocess shell=True",
            msg: "Pass command arguments as a list with shell=False to stop command injection.",
            oldLine: raw, newLine: raw.replace(/shell\s*=\s*True/, "shell=False")
          });
        }
      }
      if (lang === "js") {
        if (/\.innerHTML\s*=/.test(raw)) {
          findings.push({
            id: "xss_" + i, line: i + 1, sev: "MED", rule: "CWE-79: Potential DOM XSS (innerHTML)",
            msg: "Assigning untrusted strings to innerHTML executes scripts. Use textContent when inserting text.",
            oldLine: raw, newLine: raw.replace(/\.innerHTML\s*=/, ".textContent =")
          });
        }
        if (/document\.write\s*\(/.test(raw)) {
          findings.push({ id: "dw_" + i, line: i + 1, sev: "MED", rule: "CWE-79: Unsafe document.write()", msg: "Avoid document.write(); prefer createElement() and textContent." });
        }
      }

      /* Hardcoded secrets & API keys (Task 16 - all languages) */
      if (/(?:AKIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9_-]{16,}|AIza[0-9A-Za-z_-]{20,})/.test(raw)) {
        findings.push({
          id: "key_" + i, line: i + 1, sev: "HIGH", rule: "CWE-798: Hardcoded Cloud/API Key",
          msg: "Detected a high-entropy API key or token prefix in source code. Move it to an environment variable and rotate it."
        });
      } else {
        m = /\b(password|passwd|pwd|secret|api_?key|access_?token|auth_?token|private_?key)\b\s*[:=]\s*["']([^"']{4,})["']/i.exec(raw);
        if (m && !placeholders.test(m[2])) {
          var keyName = m[1];
          var envName = keyName.toUpperCase();
          var envExpr = (lang === "python") ? ("os.environ.get(\"" + envName + "\", \"\")")
            : (lang === "js") ? ("process.env." + envName)
            : ("getenv(\"" + envName + "\")");
          findings.push({
            id: "sec_" + i, line: i + 1, sev: "HIGH", rule: "CWE-798: Hardcoded Secret (" + keyName + ")",
            msg: "Do not commit hardcoded credentials. Read '" + envName + "' from the environment instead.",
            oldLine: raw, newLine: raw.replace("\"" + m[2] + "\"", envExpr).replace("'" + m[2] + "'", envExpr)
          });
        }
      }

      /* SQL Injection across C++, Python, JS (Task 16) */
      var hasSql = /\b(?:SELECT\s+.+\bFROM\b|INSERT\s+INTO\b|UPDATE\s+\w+\s+SET\b|DELETE\s+FROM\b)/i.test(raw);
      if (hasSql) {
        var sqliHit = (
          /\+\s*[A-Za-z_]/.test(raw) ||
          /[A-Za-z_]\w*\s*\+\s*["'`]/.test(raw) ||
          /`[^`]*\$\{/.test(raw) ||
          /\bf["']/.test(raw) ||
          /\.format\s*\(/.test(raw) ||
          /<<\s*[A-Za-z_]/.test(raw) ||
          /["']\s*%\s*[A-Za-z_(]/.test(raw)
        );
        if (sqliHit) {
          var cmt = (lang === "python") ? "# " : "// ";
          findings.push({
            id: "sqli_" + i, line: i + 1, sev: "HIGH", rule: "CWE-89: SQL Injection Risk",
            msg: "Query appears to concatenate or interpolate variables directly into SQL. Use parameterized queries (? / %s placeholders).",
            oldLine: raw, newLine: indent + cmt + "TODO: Replace with parameterized query (use ? placeholders)\n" + raw
          });
        }
      }
    }
    return findings;
  }

  function applyFix(f) {
    var code = getEditorValue();
    if (!code) return;
    var lines = code.split(/\r?\n/);
    var idx = f.line - 1;
    if (idx < 0 || idx >= lines.length || lines[idx] !== f.oldLine) {
      idx = lines.indexOf(f.oldLine);
    }
    if (idx < 0) return;

    lastSnapshot = code;
    lines[idx] = f.newLine;
    var nextCode = lines.join("\n");
    lastPatchInfo = { line: idx + 1, rule: f.rule, oldLine: f.oldLine, newLine: f.newLine };
    setEditorValue(nextCode);
    runSecurityScan();
  }

  function undoLastPatch() {
    if (lastSnapshot === null) return;
    setEditorValue(lastSnapshot);
    lastSnapshot = null;
    lastPatchInfo = null;
    runSecurityScan();
  }

  function updateStaticDiagBridge(count) {
    var hs = document.querySelectorAll("h1, h2, h3, h4, div, span, strong, p");
    var heading = null;
    for (var i = 0; i < hs.length; i++) {
      var n = hs[i];
      if (n.closest && n.closest("[data-bs-p3]")) continue;
      if (n.children.length === 0 && /^STATIC\s+DIAGNOSTICS$/i.test((n.textContent || "").trim())) {
        heading = n; break;
      }
    }
    if (!heading) return;
    var card = heading.parentElement;
    while (card && card !== document.body) {
      var r = card.getBoundingClientRect();
      if (r.height >= 90 && r.height < window.innerHeight - 40) break;
      card = card.parentElement;
    }
    if (!card || card === document.body) return;
    var note = card.querySelector(".bs-p3-diagnote");
    if (!note) {
      note = document.createElement("div");
      note.className = "bs-p3-diagnote";
      note.setAttribute("data-bs-p3", "1");
      card.appendChild(note);
    }
    var color = count > 0 ? "#fca5a5" : "#00ff9c";
    note.innerHTML =
      "<span style='color:" + color + ";font-weight:700;'>SECURITY AUDIT: " + (count > 0 ? (count + " issue(s)") : "CLEAN") + "</span>" +
      "<button type='button' class='bs-p3-btn em' style='padding:2px 7px;font-size:10px;'>OPEN AUDIT \u2193</button>";
    note.querySelector("button").addEventListener("click", function () { openTab("audit", true); });
  }

  function renderAuditPane() {
    var out = document.getElementById("bs-p3-audit-list");
    var sum = document.getElementById("bs-p3-audit-sum");
    if (!out || !sum) return;

    var high = 0, med = 0, low = 0;
    for (var i = 0; i < lastFindings.length; i++) {
      if (lastFindings[i].sev === "HIGH") high++;
      else if (lastFindings[i].sev === "MED") med++;
      else low++;
    }
    var code = getEditorValue();
    var lang = detectLang(code);
    sum.innerHTML = lastFindings.length === 0
      ? "<span class='bs-p3-badge OK'>CLEAN</span> <span class='bs-p3-muted'>Scanned " + lang.toUpperCase() + " code \u2014 no dangerous sinks, hardcoded secrets, or SQLi patterns detected.</span>"
      : "<span class='bs-p3-badge HIGH'>" + high + " HIGH</span> <span class='bs-p3-badge MED'>" + med + " MED</span> <span class='bs-p3-badge LOW'>" + low + " LOW</span> <span class='bs-p3-muted'>(" + lang.toUpperCase() + ")</span>";

    var stripBtn = document.getElementById("bs-p3-nav-audit");
    if (stripBtn) stripBtn.textContent = "SEC AUDIT (" + lastFindings.length + ")";
    var tabBtn = document.getElementById("bs-p3-tab-audit");
    if (tabBtn) tabBtn.textContent = "SEC AUDIT (" + lastFindings.length + ")";

    var html = "";
    if (lastPatchInfo) {
      html += "<div class='bs-p3-fcard' style='border-color:rgba(0,255,156,.45);'>" +
        "<div class='bs-p3-fhead'><strong style='color:#00ff9c;font-size:11px;'>LAST APPLIED PATCH (Line " + lastPatchInfo.line + " \u00b7 " + escHtml(lastPatchInfo.rule) + ")</strong>" +
        "<button type='button' class='bs-p3-btn gd' id='bs-p3-undo-btn'>UNDO PATCH</button></div>" +
        "<div class='bs-p3-diff'><div class='bs-p3-dold'>- " + escHtml(lastPatchInfo.oldLine) + "</div><div class='bs-p3-dnew'>+ " + escHtml(lastPatchInfo.newLine) + "</div></div></div>";
    }
    if (lastFindings.length === 0) {
      html += "<div class='bs-p3-muted'>Tip: click <strong>LOAD VULN DEMO</strong> above to test live C / Python / JS vulnerability flags and one-click Apply Fix diffs.</div>";
      out.innerHTML = html;
    } else {
      for (var j = 0; j < lastFindings.length; j++) {
        var f = lastFindings[j];
        html += "<div class='bs-p3-fcard'>" +
          "<div class='bs-p3-fhead'>" +
            "<div><span class='bs-p3-badge " + f.sev + "'>" + f.sev + "</span> <strong style='font-size:12px;color:#fff;'>Line " + f.line + ": " + escHtml(f.rule) + "</strong></div>" +
            "<div style='display:flex;gap:6px;'>" +
              (f.newLine ? "<button type='button' class='bs-p3-btn' data-p3-diff='" + j + "'>DIFF</button>" : "") +
              (f.newLine ? "<button type='button' class='bs-p3-btn em' data-p3-fix='" + j + "'>APPLY FIX</button>" : "") +
            "</div>" +
          "</div>" +
          "<p class='bs-p3-fmsg'>" + escHtml(f.msg) + "</p>" +
          (f.newLine ? "<div class='bs-p3-diff' id='bs-p3-df-" + j + "' style='display:none;'><div class='bs-p3-dold'>- " + escHtml(f.oldLine) + "</div><div class='bs-p3-dnew'>+ " + escHtml(f.newLine) + "</div></div>" : "") +
        "</div>";
      }
      out.innerHTML = html;

      var dBtns = out.querySelectorAll("[data-p3-diff]");
      for (var d = 0; d < dBtns.length; d++) {
        dBtns[d].addEventListener("click", function () {
          var box = document.getElementById("bs-p3-df-" + this.getAttribute("data-p3-diff"));
          if (box) box.style.display = (box.style.display === "none") ? "block" : "none";
        });
      }
      var fBtns = out.querySelectorAll("[data-p3-fix]");
      for (var k = 0; k < fBtns.length; k++) {
        fBtns[k].addEventListener("click", function () {
          var idx = parseInt(this.getAttribute("data-p3-fix"), 10);
          if (lastFindings[idx]) applyFix(lastFindings[idx]);
        });
      }
    }
    var uBtn = document.getElementById("bs-p3-undo-btn");
    if (uBtn) uBtn.addEventListener("click", undoLastPatch);
  }

  function runSecurityScan() {
    var code = getEditorValue();
    lastFindings = analyzeSecurity(code, detectLang(code));
    renderAuditPane();
    updateStaticDiagBridge(lastFindings.length);
  }

  function scheduleScan() {
    clearTimeout(scanTimer);
    scanTimer = setTimeout(runSecurityScan, 260);
  }

  /* ---------- Tasks 18-20: Interactive DSA Visualizer ---------- */
  var stackData = ["10", "24", "38"];
  var stackMsg = "Ready (LIFO: Last In, First Out).";
  var queueData = ["A", "B", "C"];
  var queueMsg = "Ready (FIFO: First In, First Out).";

  var bstRoot = null;
  var bstHighlight = [];
  var bstMsg = "Insert numbers to build a Binary Search Tree.";
  function bstInsert(node, v) {
    if (!node) return { v: v, l: null, r: null };
    if (v < node.v) node.l = bstInsert(node.l, v);
    else if (v > node.v) node.r = bstInsert(node.r, v);
    return node;
  }
  function bstMin(n) { while (n.l) n = n.l; return n; }
  function bstDelete(node, v) {
    if (!node) return null;
    if (v < node.v) node.l = bstDelete(node.l, v);
    else if (v > node.v) node.r = bstDelete(node.r, v);
    else {
      if (!node.l) return node.r;
      if (!node.r) return node.l;
      var s = bstMin(node.r);
      node.v = s.v;
      node.r = bstDelete(node.r, s.v);
    }
    return node;
  }
  function bstTraverse(node, mode, out) {
    if (!node) return;
    if (mode === "pre") out.push(node.v);
    bstTraverse(node.l, mode, out);
    if (mode === "in") out.push(node.v);
    bstTraverse(node.r, mode, out);
    if (mode === "post") out.push(node.v);
  }
  function bstHeight(n) { return n ? 1 + Math.max(bstHeight(n.l), bstHeight(n.r)) : 0; }
  [50, 30, 70, 20, 40, 60, 80].forEach(function (n) { bstRoot = bstInsert(bstRoot, n); });

  var heapMode = "max";
  var heapArr = [90, 72, 60, 40, 55, 30];
  var heapSelIdx = 0;
  var heapSwaps = [];
  var heapMsg = "Click any array cell to inspect parent, left (2i+1), and right (2i+2).";
  function heapCmp(a, b) { return heapMode === "max" ? a > b : a < b; }
  function heapifyAll() {
    for (var i = Math.floor(heapArr.length / 2) - 1; i >= 0; i--) siftDown(i, false);
  }
  function siftUp(i) {
    heapSwaps = [i];
    while (i > 0) {
      var p = Math.floor((i - 1) / 2);
      if (heapCmp(heapArr[i], heapArr[p])) {
        var t = heapArr[i]; heapArr[i] = heapArr[p]; heapArr[p] = t;
        heapSwaps.push(p);
        i = p;
      } else break;
    }
  }
  function siftDown(i, track) {
    if (track) heapSwaps = [i];
    var n = heapArr.length;
    while (true) {
      var l = 2 * i + 1, r = 2 * i + 2, best = i;
      if (l < n && heapCmp(heapArr[l], heapArr[best])) best = l;
      if (r < n && heapCmp(heapArr[r], heapArr[best])) best = r;
      if (best === i) break;
      var t = heapArr[i]; heapArr[i] = heapArr[best]; heapArr[best] = t;
      if (track) heapSwaps.push(best);
      i = best;
    }
  }

  var graphPresets = [
    {
      nodes: [
        { id: "A", x: 90, y: 120 }, { id: "B", x: 205, y: 55 }, { id: "C", x: 205, y: 185 },
        { id: "D", x: 335, y: 40 }, { id: "E", x: 335, y: 120 }, { id: "F", x: 335, y: 200 },
        { id: "G", x: 455, y: 120 }
      ],
      edges: [["A","B"],["A","C"],["B","D"],["B","E"],["C","E"],["C","F"],["D","G"],["E","G"],["F","G"]]
    },
    {
      nodes: [
        { id: "A", x: 270, y: 36 }, { id: "B", x: 145, y: 98 }, { id: "C", x: 395, y: 98 },
        { id: "D", x: 80, y: 188 }, { id: "E", x: 210, y: 188 }, { id: "F", x: 330, y: 188 },
        { id: "G", x: 460, y: 188 }
      ],
      edges: [["A","B"],["A","C"],["B","D"],["B","E"],["C","F"],["C","G"],["E","F"]]
    }
  ];
  var gPreset = 0, gMode = "BFS", gStart = "A", gFrontier = [], gVisited = [], gCurrent = null, gInit = false, gMsg = "Pick Start Node, choose BFS or DFS, then click STEP.";

  function buildAdj() {
    var gp = graphPresets[gPreset];
    var adj = {};
    for (var i = 0; i < gp.nodes.length; i++) adj[gp.nodes[i].id] = [];
    for (var j = 0; j < gp.edges.length; j++) {
      var a = gp.edges[j][0], b = gp.edges[j][1];
      adj[a].push(b); adj[b].push(a);
    }
    Object.keys(adj).forEach(function (k) { adj[k].sort(); });
    return adj;
  }
  function resetGraph() {
    clearInterval(graphPlayTimer); graphPlayTimer = null;
    gFrontier = []; gVisited = []; gCurrent = null; gInit = false;
    gMsg = "Ready at start node " + gStart + " (" + gMode + "). Click STEP.";
  }
  function stepGraph() {
    var adj = buildAdj();
    if (!gInit) {
      gInit = true;
      gFrontier = [gStart];
      gVisited = [];
      gCurrent = null;
      gMsg = "Seeded " + (gMode === "BFS" ? "Queue" : "Stack") + " with start node " + gStart + ".";
      return true;
    }
    while (gFrontier.length > 0) {
      var node = (gMode === "BFS") ? gFrontier.shift() : gFrontier.pop();
      if (gVisited.indexOf(node) >= 0) continue;
      gCurrent = node;
      gVisited.push(node);
      var nbrs = adj[node] || [];
      if (gMode === "DFS") nbrs = nbrs.slice().reverse();
      var added = [];
      for (var i = 0; i < nbrs.length; i++) {
        var nb = nbrs[i];
        if (gVisited.indexOf(nb) < 0 && (gMode === "DFS" || gFrontier.indexOf(nb) < 0)) {
          gFrontier.push(nb);
          added.push(nb);
        }
      }
      gMsg = "Visited " + node + ". " + (added.length ? ("Pushed [" + added.join(", ") + "] to " + (gMode === "BFS" ? "Queue" : "Stack") + ".") : "No unvisited neighbors added.");
      return true;
    }
    gCurrent = null;
    gMsg = "Traversal complete: " + gVisited.join(" -> ");
    clearInterval(graphPlayTimer); graphPlayTimer = null;
    return false;
  }

  function renderDsaPane() {
    var host = document.getElementById("bs-p3-dsa-host");
    if (!host) return;
    var subTabs = document.querySelectorAll("[data-p3-dsa]");
    for (var s = 0; s < subTabs.length; s++) {
      if (subTabs[s].getAttribute("data-p3-dsa") === activeDsa) subTabs[s].classList.add("active");
      else subTabs[s].classList.remove("active");
    }

    if (activeDsa === "stack") {
      var slots = "";
      for (var i = 0; i < stackData.length; i++) {
        var isTop = (i === stackData.length - 1);
        slots += "<div class='bs-p3-slot" + (isTop ? " top" : "") + "'><span>[" + i + "] " + escHtml(stackData[i]) + "</span><span>" + (isTop ? "TOP" : "") + "</span></div>";
      }
      host.innerHTML =
        "<div class='bs-p3-row'>" +
          "<input id='bs-p3-st-inp' class='bs-p3-inp' type='text' placeholder='Value (e.g. 42)' maxlength='12' style='width:140px;' />" +
          "<button type='button' class='bs-p3-btn em' id='bs-p3-st-push'>PUSH</button>" +
          "<button type='button' class='bs-p3-btn cr' id='bs-p3-st-pop'>POP</button>" +
          "<button type='button' class='bs-p3-btn' id='bs-p3-st-peek'>PEEK</button>" +
          "<button type='button' class='bs-p3-btn' id='bs-p3-st-clr'>CLEAR</button>" +
          "<span class='bs-p3-muted'>Size: " + stackData.length + " / 8 &nbsp;|&nbsp; Top Index: " + (stackData.length - 1) + "</span>" +
        "</div>" +
        "<div class='bs-p3-stackwrap'>" + (slots || "<div class='bs-p3-muted'>Stack empty</div>") + "</div>" +
        "<div class='bs-p3-muted' style='margin-top:8px;'>" + escHtml(stackMsg) + "</div>";
      document.getElementById("bs-p3-st-push").onclick = function () {
        var v = document.getElementById("bs-p3-st-inp").value.trim() || String(Math.floor(Math.random() * 90 + 10));
        if (stackData.length >= 8) { stackMsg = "Stack overflow! Max visual capacity is 8."; }
        else { stackData.push(v); stackMsg = "Pushed '" + v + "' onto top (index " + (stackData.length - 1) + ")."; }
        renderDsaPane();
      };
      document.getElementById("bs-p3-st-pop").onclick = function () {
        if (!stackData.length) stackMsg = "Stack underflow! Nothing to pop.";
        else stackMsg = "Popped '" + stackData.pop() + "' from the top.";
        renderDsaPane();
      };
      document.getElementById("bs-p3-st-peek").onclick = function () {
        stackMsg = stackData.length ? ("Top element is '" + stackData[stackData.length - 1] + "'.") : "Stack is empty.";
        renderDsaPane();
      };
      document.getElementById("bs-p3-st-clr").onclick = function () { stackData = []; stackMsg = "Stack cleared."; renderDsaPane(); };
      return;
    }

    if (activeDsa === "queue") {
      var qHtml = "";
      for (var q = 0; q < queueData.length; q++) {
        var cls = (q === 0 ? " front" : "") + (q === queueData.length - 1 ? " rear" : "");
        var tag = (q === 0 && q === queueData.length - 1) ? "F/R" : (q === 0 ? "FRONT" : (q === queueData.length - 1 ? "REAR" : "idx " + q));
        qHtml += "<div class='bs-p3-qslot" + cls + "'><div>" + escHtml(queueData[q]) + "</div><small style='font-size:9px;color:#9cc2cc;'>" + tag + "</small></div>";
        if (q < queueData.length - 1) qHtml += "<span style='color:#5c8090;'>\u2190</span>";
      }
      host.innerHTML =
        "<div class='bs-p3-row'>" +
          "<input id='bs-p3-q-inp' class='bs-p3-inp' type='text' placeholder='Value (e.g. D)' maxlength='12' style='width:140px;' />" +
          "<button type='button' class='bs-p3-btn em' id='bs-p3-q-enq'>ENQUEUE</button>" +
          "<button type='button' class='bs-p3-btn cr' id='bs-p3-q-deq'>DEQUEUE</button>" +
          "<button type='button' class='bs-p3-btn' id='bs-p3-q-peek'>PEEK</button>" +
          "<button type='button' class='bs-p3-btn' id='bs-p3-q-clr'>CLEAR</button>" +
          "<span class='bs-p3-muted'>Size: " + queueData.length + " / 8</span>" +
        "</div>" +
        "<div class='bs-p3-queuewrap'>" + (qHtml || "<div class='bs-p3-muted'>Queue empty</div>") + "</div>" +
        "<div class='bs-p3-muted' style='margin-top:8px;'>" + escHtml(queueMsg) + "</div>";
      document.getElementById("bs-p3-q-enq").onclick = function () {
        var v = document.getElementById("bs-p3-q-inp").value.trim() || String.fromCharCode(65 + (queueData.length % 26));
        if (queueData.length >= 8) queueMsg = "Queue full (visual cap 8).";
        else { queueData.push(v); queueMsg = "Enqueued '" + v + "' at rear."; }
        renderDsaPane();
      };
      document.getElementById("bs-p3-q-deq").onclick = function () {
        if (!queueData.length) queueMsg = "Queue underflow! Empty.";
        else queueMsg = "Dequeued '" + queueData.shift() + "' from front.";
        renderDsaPane();
      };
      document.getElementById("bs-p3-q-peek").onclick = function () {
        queueMsg = queueData.length ? ("Front element is '" + queueData[0] + "'.") : "Queue is empty.";
        renderDsaPane();
      };
      document.getElementById("bs-p3-q-clr").onclick = function () { queueData = []; queueMsg = "Queue cleared."; renderDsaPane(); };
      return;
    }

    if (activeDsa === "bst") {
      var h = bstHeight(bstRoot);
      var svgH = Math.max(170, h * 54 + 34);
      var edges = "", nodes = "";
      function drawBst(n, x, y, dx) {
        if (!n) return;
        if (n.l) {
          edges += "<line x1='" + x + "' y1='" + y + "' x2='" + (x - dx) + "' y2='" + (y + 52) + "' stroke='rgba(34,211,238,.45)' stroke-width='2'/>";
          drawBst(n.l, x - dx, y + 52, Math.max(22, dx / 2));
        }
        if (n.r) {
          edges += "<line x1='" + x + "' y1='" + y + "' x2='" + (x + dx) + "' y2='" + (y + 52) + "' stroke='rgba(34,211,238,.45)' stroke-width='2'/>";
          drawBst(n.r, x + dx, y + 52, Math.max(22, dx / 2));
        }
        var hit = bstHighlight.indexOf(n.v) >= 0;
        nodes += "<circle cx='" + x + "' cy='" + y + "' r='17' fill='" + (hit ? "#053322" : "#0b1926") + "' stroke='" + (hit ? "#00ff9c" : "#22d3ee") + "' stroke-width='2'/>";
        nodes += "<text x='" + x + "' y='" + (y + 4) + "' text-anchor='middle' fill='#fff' font-size='12' font-weight='700'>" + n.v + "</text>";
      }
      drawBst(bstRoot, 270, 28, 128);
      var inA = [], preA = [], postA = [];
      bstTraverse(bstRoot, "in", inA);
      bstTraverse(bstRoot, "pre", preA);
      bstTraverse(bstRoot, "post", postA);

      host.innerHTML =
        "<div class='bs-p3-row'>" +
          "<input id='bs-p3-bst-inp' class='bs-p3-inp' type='number' placeholder='Number (e.g. 45)' style='width:140px;' />" +
          "<button type='button' class='bs-p3-btn em' id='bs-p3-bst-ins'>INSERT</button>" +
          "<button type='button' class='bs-p3-btn' id='bs-p3-bst-find'>FIND</button>" +
          "<button type='button' class='bs-p3-btn cr' id='bs-p3-bst-del'>DELETE</button>" +
          "<button type='button' class='bs-p3-btn' id='bs-p3-bst-smp'>SAMPLE</button>" +
          "<button type='button' class='bs-p3-btn' id='bs-p3-bst-clr'>CLEAR</button>" +
        "</div>" +
        "<svg class='bs-p3-svg' viewBox='0 0 540 " + svgH + "'>" + edges + nodes + "</svg>" +
        "<div style='margin-top:8px;font-size:11px;line-height:1.6;'>" +
          "<div><strong style='color:#00ff9c;'>Inorder (sorted):</strong> " + (inA.join(", ") || "(empty)") + " &nbsp;|&nbsp; <strong style='color:#67e8f9;'>Height:</strong> " + h + "</div>" +
          "<div><strong style='color:#9ec6d4;'>Preorder:</strong> " + (preA.join(", ") || "(empty)") + " &nbsp;|&nbsp; <strong style='color:#9ec6d4;'>Postorder:</strong> " + (postA.join(", ") || "(empty)") + "</div>" +
          "<div class='bs-p3-muted'>" + escHtml(bstMsg) + "</div>" +
        "</div>";
      document.getElementById("bs-p3-bst-ins").onclick = function () {
        var v = parseInt(document.getElementById("bs-p3-bst-inp").value, 10);
        if (isNaN(v)) { bstMsg = "Enter a valid integer."; renderDsaPane(); return; }
        bstRoot = bstInsert(bstRoot, v); bstHighlight = [v]; bstMsg = "Inserted " + v + " into BST."; renderDsaPane();
      };
      document.getElementById("bs-p3-bst-find").onclick = function () {
        var v = parseInt(document.getElementById("bs-p3-bst-inp").value, 10);
        if (isNaN(v)) { bstMsg = "Enter a number to search."; renderDsaPane(); return; }
        var cur = bstRoot, path = [], found = false;
        while (cur) {
          path.push(cur.v);
          if (v === cur.v) { found = true; break; }
          cur = v < cur.v ? cur.l : cur.r;
        }
        bstHighlight = path;
        bstMsg = (found ? ("Found " + v) : (v + " not found")) + " via path: " + path.join(" -> ");
        renderDsaPane();
      };
      document.getElementById("bs-p3-bst-del").onclick = function () {
        var v = parseInt(document.getElementById("bs-p3-bst-inp").value, 10);
        if (isNaN(v)) { bstMsg = "Enter a number to delete."; renderDsaPane(); return; }
        bstRoot = bstDelete(bstRoot, v); bstHighlight = []; bstMsg = "Deleted " + v + " (if present)."; renderDsaPane();
      };
      document.getElementById("bs-p3-bst-smp").onclick = function () {
        bstRoot = null; bstHighlight = [];
        [50, 30, 70, 20, 40, 60, 80, 35].forEach(function (n) { bstRoot = bstInsert(bstRoot, n); });
        bstMsg = "Loaded balanced 8-node sample."; renderDsaPane();
      };
      document.getElementById("bs-p3-bst-clr").onclick = function () { bstRoot = null; bstHighlight = []; bstMsg = "BST cleared."; renderDsaPane(); };
      return;
    }

    if (activeDsa === "heap") {
      var n = heapArr.length;
      var pos = [];
      for (var i = 0; i < n; i++) {
        var lvl = Math.floor(Math.log(i + 1) / Math.LN2);
        var idxInLvl = i - (Math.pow(2, lvl) - 1);
        var slotsInLvl = Math.pow(2, lvl);
        pos.push({ x: (540 / (slotsInLvl + 1)) * (idxInLvl + 1), y: 30 + lvl * 54 });
      }
      var selL = 2 * heapSelIdx + 1, selR = 2 * heapSelIdx + 2;
      var selP = heapSelIdx > 0 ? Math.floor((heapSelIdx - 1) / 2) : -1;
      var hEdges = "", hNodes = "";
      for (var e = 0; e < n; e++) {
        var l = 2 * e + 1, r = 2 * e + 2;
        if (l < n) hEdges += "<line x1='" + pos[e].x + "' y1='" + pos[e].y + "' x2='" + pos[l].x + "' y2='" + pos[l].y + "' stroke='rgba(34,211,238,.4)' stroke-width='2'/>";
        if (r < n) hEdges += "<line x1='" + pos[e].x + "' y1='" + pos[e].y + "' x2='" + pos[r].x + "' y2='" + pos[r].y + "' stroke='rgba(34,211,238,.4)' stroke-width='2'/>";
      }
      for (var m = 0; m < n; m++) {
        var stroke = (m === heapSelIdx) ? "#00ff9c" : ((m === selL || m === selR) ? "#fbbf24" : (heapSwaps.indexOf(m) >= 0 ? "#fb7185" : "#22d3ee"));
        hNodes += "<g style='cursor:pointer' data-p3-hnode='" + m + "'>";
        hNodes += "<circle cx='" + pos[m].x + "' cy='" + pos[m].y + "' r='17' fill='#0a1622' stroke='" + stroke + "' stroke-width='2.2'/>";
        hNodes += "<text x='" + pos[m].x + "' y='" + (pos[m].y + 4) + "' text-anchor='middle' fill='#fff' font-size='12' font-weight='700'>" + heapArr[m] + "</text>";
        hNodes += "<text x='" + pos[m].x + "' y='" + (pos[m].y + 28) + "' text-anchor='middle' fill='#7fa1ad' font-size='9'>[" + m + "]</text></g>";
      }
      var arrHtml = "";
      for (var a = 0; a < n; a++) {
        var ac = (a === heapSelIdx) ? " sel" : ((a === selL || a === selR) ? " child" : "");
        arrHtml += "<div class='bs-p3-cell" + ac + "' data-p3-hcell='" + a + "'><small>i=" + a + "</small><strong>" + heapArr[a] + "</strong></div>";
      }
      var maxLvl = n > 0 ? Math.floor(Math.log(n) / Math.LN2) + 1 : 1;
      var stl = heapMode === "max"
        ? "C++ STL: priority_queue<int> pq;"
        : "C++ STL: priority_queue<int, vector<int>, greater<int>> pq;";
      var relInfo = (heapSelIdx < n)
        ? ("Selected i=" + heapSelIdx + " (val=" + heapArr[heapSelIdx] + ")  |  parent=" + (selP >= 0 ? selP : "none") + "  |  left=2i+1=" + selL + (selL < n ? ("(" + heapArr[selL] + ")") : "(none)") + "  |  right=2i+2=" + selR + (selR < n ? ("(" + heapArr[selR] + ")") : "(none)"))
        : "Heap empty.";
      host.innerHTML =
        "<div class='bs-p3-row'>" +
          "<button type='button' class='bs-p3-btn" + (heapMode === "max" ? " active" : "") + "' id='bs-p3-h-max'>MAX-HEAP</button>" +
          "<button type='button' class='bs-p3-btn" + (heapMode === "min" ? " active" : "") + "' id='bs-p3-h-min'>MIN-HEAP</button>" +
          "<input id='bs-p3-h-inp' class='bs-p3-inp' type='number' placeholder='Number' style='width:100px;' />" +
          "<button type='button' class='bs-p3-btn em' id='bs-p3-h-ins'>INSERT</button>" +
          "<button type='button' class='bs-p3-btn cr' id='bs-p3-h-ext'>EXTRACT TOP</button>" +
          "<button type='button' class='bs-p3-btn' id='bs-p3-h-smp'>SAMPLE</button>" +
        "</div>" +
        "<svg class='bs-p3-svg' viewBox='0 0 540 " + Math.max(150, maxLvl * 58 + 20) + "'>" + hEdges + hNodes + "</svg>" +
        "<div class='bs-p3-arr'>" + (arrHtml || "<span class='bs-p3-muted'>Empty</span>") + "</div>" +
        "<div style='margin-top:8px;font-size:11px;'>" +
          "<div style='color:#fde68a;'>" + escHtml(relInfo) + "</div>" +
          "<div style='color:#67e8f9;margin-top:2px;'>" + escHtml(stl) + "</div>" +
          "<div class='bs-p3-muted' style='margin-top:2px;'>" + escHtml(heapMsg) + "</div>" +
        "</div>";
      document.getElementById("bs-p3-h-max").onclick = function () { heapMode = "max"; heapifyAll(); heapSwaps = []; heapMsg = "Switched to Max-Heap (parent >= children)."; renderDsaPane(); };
      document.getElementById("bs-p3-h-min").onclick = function () { heapMode = "min"; heapifyAll(); heapSwaps = []; heapMsg = "Switched to Min-Heap (parent <= children)."; renderDsaPane(); };
      document.getElementById("bs-p3-h-ins").onclick = function () {
        var v = parseInt(document.getElementById("bs-p3-h-inp").value, 10);
        if (isNaN(v)) { heapMsg = "Enter a valid number."; renderDsaPane(); return; }
        if (heapArr.length >= 15) { heapMsg = "Max visual size is 15 nodes."; renderDsaPane(); return; }
        heapArr.push(v); siftUp(heapArr.length - 1); heapMsg = "Inserted " + v + " and sifted up."; renderDsaPane();
      };
      document.getElementById("bs-p3-h-ext").onclick = function () {
        if (!heapArr.length) { heapMsg = "Heap empty."; renderDsaPane(); return; }
        var top = heapArr[0];
        var last = heapArr.pop();
        if (heapArr.length) { heapArr[0] = last; siftDown(0, true); }
        heapSelIdx = 0; heapMsg = "Extracted root " + top + " and sifted down."; renderDsaPane();
      };
      document.getElementById("bs-p3-h-smp").onclick = function () {
        heapArr = [90, 72, 60, 40, 55, 30, 18]; heapifyAll(); heapSwaps = []; heapSelIdx = 0; heapMsg = "Loaded 7-node sample heap."; renderDsaPane();
      };
      var hCells = host.querySelectorAll("[data-p3-hcell], [data-p3-hnode]");
      for (var hc = 0; hc < hCells.length; hc++) {
        hCells[hc].onclick = function () {
          var attr = this.getAttribute("data-p3-hcell") || this.getAttribute("data-p3-hnode");
          heapSelIdx = parseInt(attr, 10) || 0;
          renderDsaPane();
        };
      }
      return;
    }

    /* Graph BFS / DFS */
    var gp = graphPresets[gPreset];
    var mapN = {};
    for (var gi = 0; gi < gp.nodes.length; gi++) mapN[gp.nodes[gi].id] = gp.nodes[gi];
    var ge = "", gn = "";
    for (var ej = 0; ej < gp.edges.length; ej++) {
      var u = mapN[gp.edges[ej][0]], w = mapN[gp.edges[ej][1]];
      ge += "<line x1='" + u.x + "' y1='" + u.y + "' x2='" + w.x + "' y2='" + w.y + "' stroke='rgba(148,163,184,.45)' stroke-width='2'/>";
    }
    for (var ni = 0; ni < gp.nodes.length; ni++) {
      var nd = gp.nodes[ni];
      var isCur = gCurrent === nd.id;
      var isVis = gVisited.indexOf(nd.id) >= 0;
      var isFr = gFrontier.indexOf(nd.id) >= 0;
      var stroke = isCur ? "#fb7185" : (isVis ? "#00ff9c" : (isFr ? "#fbbf24" : "#22d3ee"));
      var fill = isCur ? "#3b0a18" : (isVis ? "#073022" : (isFr ? "#2b2106" : "#0b1824"));
      gn += "<g style='cursor:pointer' data-p3-gnode='" + nd.id + "'>" +
        "<circle cx='" + nd.x + "' cy='" + nd.y + "' r='20' fill='" + fill + "' stroke='" + stroke + "' stroke-width='2.5'/>" +
        "<text x='" + nd.x + "' y='" + (nd.y + 5) + "' text-anchor='middle' fill='#fff' font-size='13' font-weight='700'>" + nd.id + "</text></g>";
    }
    host.innerHTML =
      "<div class='bs-p3-row'>" +
        "<button type='button' class='bs-p3-btn" + (gMode === "BFS" ? " active" : "") + "' id='bs-p3-g-bfs'>BFS (QUEUE)</button>" +
        "<button type='button' class='bs-p3-btn" + (gMode === "DFS" ? " active" : "") + "' id='bs-p3-g-dfs'>DFS (STACK)</button>" +
        "<button type='button' class='bs-p3-btn em' id='bs-p3-g-step'>STEP</button>" +
        "<button type='button' class='bs-p3-btn' id='bs-p3-g-play'>" + (graphPlayTimer ? "PAUSE" : "AUTO PLAY") + "</button>" +
        "<button type='button' class='bs-p3-btn' id='bs-p3-g-rst'>RESET</button>" +
        "<button type='button' class='bs-p3-btn' id='bs-p3-g-lay'>SWITCH GRAPH</button>" +
      "</div>" +
      "<svg class='bs-p3-svg' viewBox='0 0 540 235'>" + ge + gn + "</svg>" +
      "<div style='margin-top:8px;font-size:11px;line-height:1.6;'>" +
        "<div><strong style='color:#fbbf24;'>" + (gMode === "BFS" ? "Queue" : "Stack") + ":</strong> [" + gFrontier.join(", ") + "] &nbsp;|&nbsp; <strong style='color:#00ff9c;'>Visited:</strong> " + (gVisited.join(" \u2192 ") || "(none)") + "</div>" +
        "<div class='bs-p3-muted'>Start: <strong>" + gStart + "</strong> (click any node to change) &nbsp;|&nbsp; " + escHtml(gMsg) + "</div>" +
      "</div>";
    document.getElementById("bs-p3-g-bfs").onclick = function () { gMode = "BFS"; resetGraph(); renderDsaPane(); };
    document.getElementById("bs-p3-g-dfs").onclick = function () { gMode = "DFS"; resetGraph(); renderDsaPane(); };
    document.getElementById("bs-p3-g-step").onclick = function () { stepGraph(); renderDsaPane(); };
    document.getElementById("bs-p3-g-rst").onclick = function () { resetGraph(); renderDsaPane(); };
    document.getElementById("bs-p3-g-lay").onclick = function () { gPreset = (gPreset + 1) % graphPresets.length; resetGraph(); renderDsaPane(); };
    document.getElementById("bs-p3-g-play").onclick = function () {
      if (graphPlayTimer) { clearInterval(graphPlayTimer); graphPlayTimer = null; renderDsaPane(); return; }
      graphPlayTimer = setInterval(function () {
        var more = stepGraph();
        renderDsaPane();
        if (!more) { clearInterval(graphPlayTimer); graphPlayTimer = null; renderDsaPane(); }
      }, 650);
      renderDsaPane();
    };
    var gNodes = host.querySelectorAll("[data-p3-gnode]");
    for (var gnI = 0; gnI < gNodes.length; gnI++) {
      gNodes[gnI].onclick = function () { gStart = this.getAttribute("data-p3-gnode"); resetGraph(); renderDsaPane(); };
    }
  }

  /* ---------- Task 21: Offline Dry-Run Loop Tracer (No eval) ---------- */
  var TRACER_PRESETS = {
    cpp_sum: {
      lang: "cpp",
      code:
        "int sum = 0;\n" +
        "for (int i = 1; i <= 5; i++) {\n" +
        "  sum = sum + i;\n" +
        "  cout << sum;\n" +
        "}\n"
    },
    cpp_max: {
      lang: "cpp",
      code:
        "int arr[] = {3, 9, 2, 14, 7};\n" +
        "int maxv = arr[0];\n" +
        "for (int i = 1; i < 5; i++) {\n" +
        "  if (arr[i] > maxv) {\n" +
        "    maxv = arr[i];\n" +
        "  }\n" +
        "}\n" +
        "cout << maxv;\n"
    },
    py_range: {
      lang: "python",
      code:
        "total = 0\n" +
        "nums = [2, 4, 6, 8]\n" +
        "for i in range(0, 4):\n" +
        "  total += nums[i]\n" +
        "  print(total)\n"
    },
    py_while: {
      lang: "python",
      code:
        "n = 4\n" +
        "fact = 1\n" +
        "while n > 0:\n" +
        "  fact = fact * n\n" +
        "  n -= 1\n" +
        "print(fact)\n"
    }
  };

  function tokenizeExpr(expr) {
    var toks = [], i = 0, s = String(expr || "");
    while (i < s.length) {
      var ch = s[i];
      if (/\s/.test(ch)) { i++; continue; }
      if (ch === "\"" || ch === "'") {
        var q = ch, j = i + 1, str = "";
        while (j < s.length && s[j] !== q) { str += s[j]; j++; }
        toks.push({ t: "str", v: str }); i = j + 1; continue;
      }
      var two = s.slice(i, i + 2);
      if (/^(?:<=|>=|==|!=|&&|\|\||\/\/)$/.test(two)) {
        toks.push({ t: "op", v: two }); i += 2; continue;
      }
      if (/[+\-*/%<>()[\],!]/.test(ch)) {
        toks.push({ t: "op", v: ch }); i++; continue;
      }
      if (/[0-9]/.test(ch)) {
        var nm = "";
        while (i < s.length && /[0-9.]/.test(s[i])) { nm += s[i]; i++; }
        toks.push({ t: "num", v: parseFloat(nm) }); continue;
      }
      if (/[A-Za-z_]/.test(ch)) {
        var id = "";
        while (i < s.length && /[A-Za-z0-9_.]/.test(s[i])) { id += s[i]; i++; }
        if (id === "and") toks.push({ t: "op", v: "&&" });
        else if (id === "or") toks.push({ t: "op", v: "||" });
        else if (id === "not") toks.push({ t: "op", v: "!" });
        else if (id === "true" || id === "True") toks.push({ t: "num", v: 1 });
        else if (id === "false" || id === "False") toks.push({ t: "num", v: 0 });
        else toks.push({ t: "id", v: id });
        continue;
      }
      i++;
    }
    return toks;
  }

  function safeEval(expr, env, lang) {
    var toks = tokenizeExpr(expr);
    var p = 0;
    function peek() { return toks[p]; }
    function next() { return toks[p++]; }
    function parseOr() {
      var v = parseAnd();
      while (peek() && peek().v === "||") { next(); v = (v || parseAnd()) ? 1 : 0; }
      return v;
    }
    function parseAnd() {
      var v = parseCmp();
      while (peek() && peek().v === "&&") { next(); v = (v && parseCmp()) ? 1 : 0; }
      return v;
    }
    function parseCmp() {
      var v = parseAdd();
      while (peek() && /^(?:==|!=|<|<=|>|>=)$/.test(peek().v)) {
        var op = next().v, r = parseAdd();
        if (op === "==") v = (v == r) ? 1 : 0;
        else if (op === "!=") v = (v != r) ? 1 : 0;
        else if (op === "<") v = (v < r) ? 1 : 0;
        else if (op === "<=") v = (v <= r) ? 1 : 0;
        else if (op === ">") v = (v > r) ? 1 : 0;
        else if (op === ">=") v = (v >= r) ? 1 : 0;
      }
      return v;
    }
    function parseAdd() {
      var v = parseMul();
      while (peek() && (peek().v === "+" || peek().v === "-")) {
        var op = next().v, r = parseMul();
        v = op === "+" ? (v + r) : (v - r);
      }
      return v;
    }
    function parseMul() {
      var v = parseUnary();
      while (peek() && /^(?:\*|\/|\/\/|%)$/.test(peek().v)) {
        var op = next().v, r = parseUnary();
        if (op === "*") v = v * r;
        else if (op === "%") v = r === 0 ? 0 : (v % r);
        else if (op === "//") v = r === 0 ? 0 : Math.floor(v / r);
        else { v = r === 0 ? 0 : (lang === "python" ? (v / r) : Math.trunc(v / r)); }
      }
      return v;
    }
    function parseUnary() {
      if (peek() && peek().v === "-") { next(); return -parseUnary(); }
      if (peek() && peek().v === "+") { next(); return +parseUnary(); }
      if (peek() && peek().v === "!") { next(); return parseUnary() ? 0 : 1; }
      return parsePrimary();
    }
    function parsePrimary() {
      var tk = next();
      if (!tk) return 0;
      if (tk.t === "num" || tk.t === "str") return tk.v;
      if (tk.v === "(") {
        var inner = parseOr();
        if (peek() && peek().v === ")") next();
        return inner;
      }
      if (tk.t === "id") {
        if (tk.v === "len" && peek() && peek().v === "(") {
          next();
          var arg = parseOr();
          if (peek() && peek().v === ")") next();
          return (Array.isArray(arg) || typeof arg === "string") ? arg.length : 0;
        }
        var val = env.hasOwnProperty(tk.v) ? env[tk.v] : 0;
        if (peek() && peek().v === "[") {
          next();
          var ix = parseOr();
          if (peek() && peek().v === "]") next();
          return Array.isArray(val) ? (val[ix] !== undefined ? val[ix] : 0) : 0;
        }
        if (/\.(?:size|length)$/.test(tk.v)) {
          var base = tk.v.split(".")[0];
          if (Array.isArray(env[base])) return env[base].length;
        }
        return val;
      }
      return 0;
    }
    return parseOr();
  }

  function cloneEnv(env) {
    var out = {};
    Object.keys(env).forEach(function (k) { out[k] = Array.isArray(env[k]) ? env[k].slice() : env[k]; });
    return out;
  }

  function parseArrayLit(txt, env, lang) {
    var inner = txt.trim().replace(/^[\[{]|[\]}]$/g, "");
    if (!inner.trim()) return [];
    return inner.split(",").map(function (p) { return safeEval(p.trim(), env, lang); });
  }

  function buildTrace(code, lang) {
    var rawLines = String(code || "").split(/\r?\n/);
    var frames = [];
    var env = {};
    var output = [];
    var MAX_STEPS = 120;

    function pushFrame(lineNo, prevEnv, note) {
      if (frames.length >= MAX_STEPS) return;
      frames.push({ line: lineNo + 1, vars: cloneEnv(env), prev: cloneEnv(prevEnv), out: output.slice(), note: note || "" });
    }

    function runSimple(stmt, lineNo) {
      var s = stmt.trim().replace(/;+\s*$/, "");
      if (!s || /^\/\//.test(s) || /^#/.test(s) || /^#include\b/.test(s) || /^using\s+namespace\b/.test(s) || s === "{" || s === "}" || /^(?:int|void)\s+main\s*\(/.test(s) || /^return\b/.test(s)) return;
      var prev = cloneEnv(env), m;

      /* cout / printf / print */
      if (/^cout\s*<</.test(s)) {
        var parts = s.replace(/^cout\s*<</, "").split("<<");
        var txt = "";
        for (var pi = 0; pi < parts.length; pi++) {
          var p = parts[pi].trim();
          if (p === "endl" || p === "std::endl") continue;
          txt += String(safeEval(p, env, lang));
        }
        output.push(txt);
        pushFrame(lineNo, prev, "Printed: " + txt);
        return;
      }
      m = /^(?:print|console\.log)\s*\((.*)\)$/.exec(s);
      if (m) {
        var pv = String(safeEval(m[1], env, lang));
        output.push(pv);
        pushFrame(lineNo, prev, "Printed: " + pv);
        return;
      }
      m = /^printf\s*\((.+)\)$/.exec(s);
      if (m) {
        output.push(m[1].trim());
        pushFrame(lineNo, prev, "printf called");
        return;
      }

      /* Array init */
      m = /^(?:(?:int|long|double|float|const|let|var)\s+)?([A-Za-z_]\w*)\s*(?:\[\s*\])?\s*=\s*(\{[^}]*\}|\[[^\]]*\])$/.exec(s);
      if (m) {
        env[m[1]] = parseArrayLit(m[2], env, lang);
        pushFrame(lineNo, prev, "Array " + m[1] + " initialized");
        return;
      }

      /* Increment / decrement */
      m = /^([A-Za-z_]\w*)\s*(\+\+|--)$/.exec(s) || /^(\+\+|--)\s*([A-Za-z_]\w*)$/.exec(s);
      if (m) {
        var vName = (m[1] === "++" || m[1] === "--") ? m[2] : m[1];
        var isInc = (m[1] === "++" || m[2] === "++");
        env[vName] = (Number(env[vName]) || 0) + (isInc ? 1 : -1);
        pushFrame(lineNo, prev, vName + (isInc ? "++" : "--") + " -> " + env[vName]);
        return;
      }

      /* Compound assign */
      m = /^(?:(?:int|long|double|float|auto|let|var)\s+)?([A-Za-z_]\w*)\s*(\+=|-=|\*=)\s*(.+)$/.exec(s);
      if (m) {
        var vn = m[1], rhs = Number(safeEval(m[3], env, lang));
        var cur = Number(env[vn]) || 0;
        env[vn] = m[2] === "+=" ? cur + rhs : (m[2] === "-=" ? cur - rhs : cur * rhs);
        pushFrame(lineNo, prev, vn + " " + m[2] + " " + rhs + " -> " + env[vn]);
        return;
      }

      /* Simple assign */
      m = /^(?:(?:int|long|double|float|auto|let|var)\s+)?([A-Za-z_]\w*)\s*=\s*(.+)$/.exec(s);
      if (m) {
        env[m[1]] = safeEval(m[2], env, lang);
        pushFrame(lineNo, prev, m[1] + " = " + JSON.stringify(env[m[1]]));
      }
    }

    function findBraceBlock(startIdx) {
      var depth = 0, opened = false;
      for (var i = startIdx; i < rawLines.length; i++) {
        var ln = rawLines[i];
        for (var c = 0; c < ln.length; c++) {
          if (ln[c] === "{") { depth++; opened = true; }
          else if (ln[c] === "}") { depth--; if (opened && depth === 0) return { start: startIdx + 1, end: i - 1, next: i + 1 }; }
        }
      }
      return { start: startIdx + 1, end: Math.min(rawLines.length - 1, startIdx + 1), next: startIdx + 2 };
    }

    function findIndentBlock(startIdx) {
      var baseInd = (rawLines[startIdx].match(/^\s*/) || [""])[0].length;
      var i = startIdx + 1;
      while (i < rawLines.length) {
        if (rawLines[i].trim() === "") { i++; continue; }
        var ind = (rawLines[i].match(/^\s*/) || [""])[0].length;
        if (ind <= baseInd) break;
        i++;
      }
      return { start: startIdx + 1, end: i - 1, next: i };
    }

    function execRange(lo, hi) {
      var i = lo;
      while (i <= hi && frames.length < MAX_STEPS) {
        var raw = rawLines[i];
        var t = raw.trim();
        if (!t || t === "{" || t === "}") { i++; continue; }

        var mfPy = /^for\s+([A-Za-z_]\w*)\s+in\s+range\s*\(([^)]+)\)\s*:$/.exec(t);
        if (mfPy) {
          var args = mfPy[2].split(",").map(function (x) { return Number(safeEval(x, env, lang)); });
          var rStart = args.length >= 2 ? args[0] : 0;
          var rStop = args.length >= 2 ? args[1] : args[0];
          var rStep = args.length >= 3 ? args[2] : 1;
          var blk = findIndentBlock(i);
          for (var val = rStart; (rStep > 0 ? val < rStop : val > rStop) && frames.length < MAX_STEPS; val += rStep) {
            var pv = cloneEnv(env);
            env[mfPy[1]] = val;
            pushFrame(i, pv, "Loop " + mfPy[1] + " = " + val);
            execRange(blk.start, blk.end);
          }
          i = blk.next; continue;
        }

        var mfC = /^for\s*\(([^;]+);([^;]+);([^)]+)\)\s*\{?$/.exec(t);
        if (mfC) {
          var blkC = findBraceBlock(i);
          runSimple(mfC[1], i);
          var guard = 0;
          while (safeEval(mfC[2], env, lang) && frames.length < MAX_STEPS && guard++ < 40) {
            pushFrame(i, env, "Condition true: " + mfC[2].trim());
            execRange(blkC.start, blkC.end);
            runSimple(mfC[3], i);
          }
          i = blkC.next; continue;
        }

        var mw = /^while\s*\(?(.+?)\)?\s*(?:\{|:)$/.exec(t);
        if (mw) {
          var blkW = (lang === "python") ? findIndentBlock(i) : findBraceBlock(i);
          var wg = 0;
          while (safeEval(mw[1], env, lang) && frames.length < MAX_STEPS && wg++ < 40) {
            pushFrame(i, env, "While true: " + mw[1].trim());
            execRange(blkW.start, blkW.end);
          }
          i = blkW.next; continue;
        }

        var mi = /^if\s*\(?(.+?)\)?\s*(?:\{|:)$/.exec(t);
        if (mi) {
          var blkI = (lang === "python") ? findIndentBlock(i) : findBraceBlock(i);
          var cond = Boolean(safeEval(mi[1], env, lang));
          pushFrame(i, env, "If (" + mi[1].trim() + ") is " + (cond ? "TRUE" : "FALSE"));
          if (cond) execRange(blkI.start, blkI.end);
          i = blkI.next; continue;
        }

        runSimple(t, i);
        i++;
      }
    }

    execRange(0, rawLines.length - 1);
    return frames;
  }

  function renderTracer() {
    var codeEl = document.getElementById("bs-p3-tr-code");
    var watchEl = document.getElementById("bs-p3-tr-watch");
    var outEl = document.getElementById("bs-p3-tr-out");
    var stepLbl = document.getElementById("bs-p3-tr-step");
    var src = (document.getElementById("bs-p3-tr-src") || {}).value || "";
    if (!codeEl || !watchEl || !outEl || !stepLbl) return;

    var lines = src.split(/\r?\n/);
    var f = traceFrames[traceIdx] || null;
    var cHtml = "";
    for (var i = 0; i < lines.length; i++) {
      var cur = f && f.line === i + 1;
      cHtml += "<div class='bs-p3-cline" + (cur ? " cur" : "") + "'><span class='bs-p3-lno'>" + (i + 1) + "</span><span>" + escHtml(lines[i]) + "</span></div>";
    }
    codeEl.innerHTML = cHtml;

    if (!f) {
      watchEl.innerHTML = "<tr><td colspan='2' class='bs-p3-muted'>Click RUN TRACE to inspect variables line by line.</td></tr>";
      outEl.textContent = "(no output yet)";
      stepLbl.textContent = "Step 0 / 0";
      return;
    }
    stepLbl.textContent = "Step " + (traceIdx + 1) + " / " + traceFrames.length + (f.note ? (" \u2014 " + f.note) : "");
    var keys = Object.keys(f.vars);
    var wHtml = "";
    for (var k = 0; k < keys.length; k++) {
      var key = keys[k];
      var valStr = JSON.stringify(f.vars[key]);
      var prevStr = f.prev.hasOwnProperty(key) ? JSON.stringify(f.prev[key]) : undefined;
      var chg = valStr !== prevStr;
      wHtml += "<tr class='" + (chg ? "chg" : "") + "'><td><strong>" + escHtml(key) + "</strong></td><td>" + escHtml(valStr) + "</td></tr>";
    }
    watchEl.innerHTML = wHtml || "<tr><td colspan='2' class='bs-p3-muted'>(no variables yet)</td></tr>";
    outEl.textContent = f.out.length ? f.out.join("\n") : "(no output yet)";
  }

  /* ---------- Task 22: Expanded Bug Hunt & Output Quiz ---------- */
  var QUIZ_BANK = [
    { id: "q1", cat: "C/C++", prompt: "What happens with this loop on int arr[5]?", code: "for (int i = 0; i <= 5; i++)\n  cout << arr[i];", opts: ["Prints 5 items cleanly", "Off-by-one out-of-bounds read at arr[5]", "Skips arr[0]", "Infinite loop"], ans: 1, exp: "Valid indices for size 5 are 0..4. Use i < 5 instead of i <= 5." },
    { id: "q2", cat: "C/C++", prompt: "Spot the stream operator typo:", code: "int x;\ncin << x;\ncout >> x;", opts: ["Missing return type", "Both << and >> are backwards", "x must be float", "No bug"], ans: 1, exp: "Input uses cin >> x (extraction); output uses cout << x (insertion)." },
    { id: "q3", cat: "C/C++", prompt: "What is printed?", code: "int x = 5;\nif (x = 3) cout << \"A\";\nelse cout << \"B\";", opts: ["B", "A", "Compiler error", "Nothing"], ans: 1, exp: "Single = assigns 3 to x (truthy). Use == for equality comparison." },
    { id: "q4", cat: "C/C++", prompt: "What does 5 / 2 evaluate to in C++?", code: "cout << (5 / 2);", opts: ["2.5", "2", "3", "2.0"], ans: 1, exp: "Integer division truncates the decimal part; use 5.0 / 2 for 2.5." },
    { id: "q5", cat: "DSA", prompt: "In a 0-indexed Heap array, where are node i's children?", code: "int parent = i;", opts: ["2*i and 2*i + 1", "2*i + 1 and 2*i + 2", "i + 1 and i + 2", "(i - 1)/2 and i + 1"], ans: 1, exp: "0-indexed complete binary heaps place left child at 2i+1 and right child at 2i+2." },
    { id: "q6", cat: "DSA", prompt: "Which C++ STL declaration creates a Min-Heap?", code: "#include <queue>", opts: ["priority_queue<int> pq;", "priority_queue<int, vector<int>, greater<int>> pq;", "stack<int> pq;", "queue<int> pq;"], ans: 1, exp: "Default priority_queue is a Max-Heap; pass greater<int> for a Min-Heap." },
    { id: "q7", cat: "DSA", prompt: "In a B-Tree of order m, a node with k children holds how many keys?", code: "Order = m, children = k", opts: ["k + 1 keys", "k - 1 keys", "m keys always", "2k keys"], ans: 1, exp: "Every internal B-Tree node with k children stores k - 1 separating keys." },
    { id: "q8", cat: "DSA", prompt: "Which data structure drives Breadth-First Search (BFS)?", code: "Graph shortest-path (unweighted)", opts: ["Stack (LIFO)", "Queue (FIFO)", "Trie", "Expression Tree"], ans: 1, exp: "BFS explores level by level using a FIFO Queue; DFS uses a Stack/recursion." },
    { id: "q9", cat: "SECURITY", prompt: "Why is gets(buf) banned in C11?", code: "char buf[32];\ngets(buf);", opts: ["It only reads numbers", "No bounds check -> stack buffer overflow", "Too slow on large files", "Cannot read spaces"], ans: 1, exp: "Replace with fgets(buf, sizeof(buf), stdin) so input stops at buffer capacity." },
    { id: "q10", cat: "SECURITY", prompt: "What vulnerability exists here?", code: "printf(userInput);", opts: ["SQL Injection", "Format String Bug (CWE-134)", "CSRF", "Open Redirect"], ans: 1, exp: "Attackers can pass %x or %n to leak/write memory. Always use printf(\"%s\", userInput)." },
    { id: "q11", cat: "SECURITY", prompt: "Which query safely stops SQL Injection?", code: "user = input()", opts: ["\"SELECT * FROM u WHERE name='\" + user + \"'\"", "f\"SELECT * FROM u WHERE name='{user}'\"", "cursor.execute(\"SELECT * FROM u WHERE name=?\", (user,))", "\"SELECT * FROM u\".format(user)"], ans: 2, exp: "Parameterized queries keep user input strictly as data, never executable SQL." },
    { id: "q12", cat: "SECURITY", prompt: "How do you fix unbounded scanf(\"%s\", buf) for char buf[64]?", code: "char buf[64];\nscanf(\"%s\", buf);", opts: ["scanf(\"%64s\", buf)", "scanf(\"%63s\", buf)", "scanf(\"%d\", buf)", "gets(buf)"], ans: 1, exp: "Reserve 1 byte for the null terminator '\\0', so max width for buf[64] is %63s." },
    { id: "q13", cat: "PYTHON", prompt: "What numbers does range(5) generate?", code: "for i in range(5): print(i)", opts: ["1, 2, 3, 4, 5", "0, 1, 2, 3, 4", "0, 1, 2, 3, 4, 5", "1, 2, 3, 4"], ans: 1, exp: "range(stop) starts at 0 and stops BEFORE the end value." },
    { id: "q14", cat: "PYTHON", prompt: "Which line raises an IndexError on nums = [10, 20, 30]?", code: "nums = [10, 20, 30]", opts: ["nums[0]", "nums[-1]", "nums[len(nums)]", "nums[len(nums) - 1]"], ans: 2, exp: "len(nums) is 3, while valid positive indices are 0, 1, and 2." },
    { id: "q15", cat: "PYTHON", prompt: "What does 5 / 2 return in Python 3?", code: "print(5 / 2)", opts: ["2", "2.5", "3", "TypeError"], ans: 1, exp: "Single / gives true float division (2.5); use // for integer floor division (2)." },
    { id: "q16", cat: "PYTHON", prompt: "What happens when yaml.load(data) is called without SafeLoader?", code: "import yaml\nobj = yaml.load(raw)", opts: ["SyntaxError", "Arbitrary object/code execution risk", "Returns None", "Strips comments only"], ans: 1, exp: "Always use yaml.safe_load(raw) for untrusted YAML." }
  ];

  var qState = safeJson(lsGet(QUIZ_KEY), null) || { answered: {}, streak: 0, best: 0 };
  var curQIdx = 0;

  function saveQuiz() { lsSet(QUIZ_KEY, JSON.stringify(qState)); }
  function getFilteredQuiz() {
    if (activeQuizCat === "ALL") return QUIZ_BANK;
    return QUIZ_BANK.filter(function (q) { return q.cat === activeQuizCat; });
  }
  function renderQuizPane() {
    var box = document.getElementById("bs-p3-quiz-box");
    var stat = document.getElementById("bs-p3-quiz-stat");
    if (!box || !stat) return;
    var ansKeys = Object.keys(qState.answered);
    var okCnt = 0;
    for (var i = 0; i < ansKeys.length; i++) if (qState.answered[ansKeys[i]].ok) okCnt++;
    var acc = ansKeys.length ? Math.round((okCnt / ansKeys.length) * 100) : 0;
    stat.innerHTML = "<strong>" + okCnt + " / " + QUIZ_BANK.length + "</strong> correct &nbsp;|&nbsp; Accuracy: <strong>" + acc + "%</strong> &nbsp;|&nbsp; Streak: <strong>" + qState.streak + "</strong> (Best " + qState.best + ")";

    var list = getFilteredQuiz();
    if (curQIdx >= list.length) curQIdx = 0;
    var q = list[curQIdx];
    var saved = qState.answered[q.id];

    var optsHtml = "";
    for (var oi = 0; oi < q.opts.length; oi++) {
      var cls = "";
      if (saved) {
        if (oi === q.ans) cls = " ok";
        else if (oi === saved.pick) cls = " bad";
      }
      optsHtml += "<button type='button' class='bs-p3-opt" + cls + "' data-p3-qopt='" + oi + "'" + (saved ? " disabled" : "") + ">" + String.fromCharCode(65 + oi) + ". " + escHtml(q.opts[oi]) + "</button>";
    }
    box.innerHTML =
      "<div class='bs-p3-fhead' style='margin-bottom:8px;'>" +
        "<div><span class='bs-p3-pill'>" + escHtml(q.cat) + "</span> <strong style='color:#fff;font-size:13px;'>Q" + (curQIdx + 1) + "/" + list.length + ": " + escHtml(q.prompt) + "</strong></div>" +
      "</div>" +
      "<pre class='bs-p3-code' style='margin-bottom:8px;'>" + escHtml(q.code) + "</pre>" +
      optsHtml +
      (saved ? ("<div class='bs-p3-diagnote' style='border-color:" + (saved.ok ? "#00ff9c" : "#fb7185") + ";'><span><strong style='color:" + (saved.ok ? "#00ff9c" : "#fca5a5") + ";'>" + (saved.ok ? "CORRECT!" : "NOT QUITE:") + "</strong> " + escHtml(q.exp) + "</span></div>") : "") +
      "<div class='bs-p3-row' style='margin-top:10px;margin-bottom:0;'>" +
        "<button type='button' class='bs-p3-btn' id='bs-p3-q-prev'>\u2190 PREV</button>" +
        "<button type='button' class='bs-p3-btn em' id='bs-p3-q-next'>NEXT \u2192</button>" +
        "<button type='button' class='bs-p3-btn cr' id='bs-p3-q-rst'>RESET QUIZ</button>" +
      "</div>";

    var oBtns = box.querySelectorAll("[data-p3-qopt]");
    for (var ob = 0; ob < oBtns.length; ob++) {
      oBtns[ob].onclick = function () {
        var pick = parseInt(this.getAttribute("data-p3-qopt"), 10);
        var ok = (pick === q.ans);
        qState.answered[q.id] = { ok: ok, pick: pick };
        if (ok) { qState.streak++; if (qState.streak > qState.best) qState.best = qState.streak; }
        else qState.streak = 0;
        saveQuiz();
        renderQuizPane();
      };
    }
    document.getElementById("bs-p3-q-prev").onclick = function () { curQIdx = (curQIdx - 1 + list.length) % list.length; renderQuizPane(); };
    document.getElementById("bs-p3-q-next").onclick = function () { curQIdx = (curQIdx + 1) % list.length; renderQuizPane(); };
    var rstBtn = document.getElementById("bs-p3-q-rst");
    rstBtn.onclick = function () {
      if (this.getAttribute("data-arm") !== "1") {
        this.setAttribute("data-arm", "1");
        this.textContent = "CLICK AGAIN TO RESET";
        return;
      }
      qState = { answered: {}, streak: 0, best: 0 };
      saveQuiz(); curQIdx = 0; renderQuizPane();
    };
  }

  /* ---------- UI Mount ---------- */
  function openTab(name, scroll) {
    activeTab = name;
    var tabs = document.querySelectorAll("[data-p3-tab]");
    for (var i = 0; i < tabs.length; i++) {
      if (tabs[i].getAttribute("data-p3-tab") === name) tabs[i].classList.add("active");
      else tabs[i].classList.remove("active");
    }
    var panes = document.querySelectorAll(".bs-p3-pane");
    for (var j = 0; j < panes.length; j++) {
      if (panes[j].id === "bs-p3-pane-" + name) panes[j].classList.add("active");
      else panes[j].classList.remove("active");
    }
    if (name === "audit") runSecurityScan();
    else if (name === "dsa") renderDsaPane();
    else if (name === "tracer") renderTracer();
    else if (name === "quiz") renderQuizPane();
    if (scroll) {
      var dock = document.getElementById("bs-p3-dock");
      if (dock && dock.scrollIntoView) dock.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function mountUi() {
    if (document.getElementById("bs-p3-dock")) return;
    var main = document.querySelector("main") || document.body;

    var strip = document.createElement("div");
    strip.id = "bs-p3-strip";
    strip.setAttribute("data-bs-p3", "1");
    strip.innerHTML =
      "<span id='bs-p3-strip-lbl'>PHASE 3 // COMPILER WORKBENCH</span>" +
      "<div class='bs-p3-nav'>" +
        "<button type='button' class='bs-p3-btn cr' id='bs-p3-nav-audit'>SEC AUDIT (0)</button>" +
        "<button type='button' class='bs-p3-btn em' id='bs-p3-nav-dsa'>DSA SANDBOX</button>" +
        "<button type='button' class='bs-p3-btn' id='bs-p3-nav-tracer'>STEP TRACER</button>" +
        "<button type='button' class='bs-p3-btn gd' id='bs-p3-nav-quiz'>BUG HUNT</button>" +
      "</div>";
    main.insertBefore(strip, main.firstChild);

    var dock = document.createElement("section");
    dock.id = "bs-p3-dock";
    dock.setAttribute("data-bs-p3", "1");
    dock.innerHTML =
      "<div class='bs-p3-hdr'>" +
        "<div class='bs-p3-tabs'>" +
          "<button type='button' class='bs-p3-tab active' id='bs-p3-tab-audit' data-p3-tab='audit'>SEC AUDIT (0)</button>" +
          "<button type='button' class='bs-p3-tab' data-p3-tab='dsa'>DSA SANDBOX</button>" +
          "<button type='button' class='bs-p3-tab' data-p3-tab='tracer'>STEP TRACER</button>" +
          "<button type='button' class='bs-p3-tab' data-p3-tab='quiz'>BUG HUNT (16)</button>" +
        "</div>" +
        "<div class='bs-p3-nav'>" +
          "<label class='bs-p3-muted' for='bs-p3-lang'>Lang:</label>" +
          "<select id='bs-p3-lang' class='bs-p3-sel'>" +
            "<option value='auto'>Auto</option><option value='c'>C</option><option value='cpp'>C++</option><option value='python'>Python</option><option value='js'>JavaScript</option>" +
          "</select>" +
        "</div>" +
      "</div>" +
      "<div class='bs-p3-body'>" +
        "<div class='bs-p3-pane active' id='bs-p3-pane-audit'>" +
          "<div class='bs-p3-row' style='justify-content:space-between;'>" +
            "<div id='bs-p3-audit-sum'></div>" +
            "<div class='bs-p3-nav'>" +
              "<button type='button' class='bs-p3-btn em' id='bs-p3-rescan'>RESCAN CODE</button>" +
              "<button type='button' class='bs-p3-btn gd' id='bs-p3-demo-vuln'>LOAD VULN DEMO</button>" +
            "</div>" +
          "</div>" +
          "<div id='bs-p3-audit-list'></div>" +
        "</div>" +
        "<div class='bs-p3-pane' id='bs-p3-pane-dsa'>" +
          "<div class='bs-p3-row'>" +
            "<button type='button' class='bs-p3-btn active' data-p3-dsa='stack'>STACK</button>" +
            "<button type='button' class='bs-p3-btn' data-p3-dsa='queue'>QUEUE</button>" +
            "<button type='button' class='bs-p3-btn' data-p3-dsa='bst'>BST</button>" +
            "<button type='button' class='bs-p3-btn' data-p3-dsa='heap'>MAX / MIN HEAP</button>" +
            "<button type='button' class='bs-p3-btn' data-p3-dsa='graph'>BFS / DFS GRAPH</button>" +
          "</div>" +
          "<div id='bs-p3-dsa-host' class='bs-p3-box'></div>" +
        "</div>" +
        "<div class='bs-p3-pane' id='bs-p3-pane-tracer'>" +
          "<div class='bs-p3-row'>" +
            "<button type='button' class='bs-p3-btn' data-p3-tp='cpp_sum'>C++ FOR SUM</button>" +
            "<button type='button' class='bs-p3-btn' data-p3-tp='cpp_max'>C++ ARRAY MAX</button>" +
            "<button type='button' class='bs-p3-btn' data-p3-tp='py_range'>PY RANGE SUM</button>" +
            "<button type='button' class='bs-p3-btn' data-p3-tp='py_while'>PY WHILE</button>" +
            "<button type='button' class='bs-p3-btn em' id='bs-p3-tr-load'>LOAD EDITOR</button>" +
            "<button type='button' class='bs-p3-btn gd' id='bs-p3-tr-run'>RUN TRACE</button>" +
          "</div>" +
          "<div class='bs-p3-grid2'>" +
            "<div class='bs-p3-box'>" +
              "<div class='bs-p3-muted' style='margin-bottom:5px;'>Editable Snippet (supports loops, arrays, if, cout/print)</div>" +
              "<textarea id='bs-p3-tr-src' class='bs-p3-ta' rows='7' style='width:100%;resize:vertical;'></textarea>" +
              "<div class='bs-p3-row' style='margin-top:8px;margin-bottom:0;'>" +
                "<button type='button' class='bs-p3-btn' id='bs-p3-tr-back'>\u2190 BACK</button>" +
                "<button type='button' class='bs-p3-btn em' id='bs-p3-tr-next'>STEP \u2192</button>" +
                "<button type='button' class='bs-p3-btn' id='bs-p3-tr-play'>PLAY</button>" +
                "<button type='button' class='bs-p3-btn' id='bs-p3-tr-rst'>RESET</button>" +
              "</div>" +
              "<div id='bs-p3-tr-step' class='bs-p3-muted' style='margin-top:6px;'></div>" +
            "</div>" +
            "<div class='bs-p3-box'>" +
              "<div id='bs-p3-tr-code' class='bs-p3-code' style='margin-bottom:8px;'></div>" +
              "<table class='bs-p3-watch'><thead><tr><th>Variable</th><th>Value</th></tr></thead><tbody id='bs-p3-tr-watch'></tbody></table>" +
              "<div style='margin-top:8px;'><div class='bs-p3-muted'>Simulated Output:</div><pre id='bs-p3-tr-out' class='bs-p3-code' style='max-height:80px;'></pre></div>" +
            "</div>" +
          "</div>" +
        "</div>" +
        "<div class='bs-p3-pane' id='bs-p3-pane-quiz'>" +
          "<div class='bs-p3-row' style='justify-content:space-between;'>" +
            "<div class='bs-p3-nav'>" +
              "<button type='button' class='bs-p3-btn active' data-p3-qcat='ALL'>ALL</button>" +
              "<button type='button' class='bs-p3-btn' data-p3-qcat='C/C++'>C/C++</button>" +
              "<button type='button' class='bs-p3-btn' data-p3-qcat='DSA'>DSA</button>" +
              "<button type='button' class='bs-p3-btn' data-p3-qcat='SECURITY'>SECURITY</button>" +
              "<button type='button' class='bs-p3-btn' data-p3-qcat='PYTHON'>PYTHON</button>" +
            "</div>" +
            "<div id='bs-p3-quiz-stat' class='bs-p3-muted'></div>" +
          "</div>" +
          "<div id='bs-p3-quiz-box' class='bs-p3-box'></div>" +
        "</div>" +
      "</div>";
    main.appendChild(dock);

    /* Wire quick-jump strip */
    document.getElementById("bs-p3-nav-audit").onclick = function () { openTab("audit", true); };
    document.getElementById("bs-p3-nav-dsa").onclick = function () { openTab("dsa", true); };
    document.getElementById("bs-p3-nav-tracer").onclick = function () { openTab("tracer", true); };
    document.getElementById("bs-p3-nav-quiz").onclick = function () { openTab("quiz", true); };

    /* Wire main tabs */
    var tabs = dock.querySelectorAll("[data-p3-tab]");
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].onclick = function () { openTab(this.getAttribute("data-p3-tab"), false); };
    }
    document.getElementById("bs-p3-lang").onchange = runSecurityScan;
    document.getElementById("bs-p3-rescan").onclick = runSecurityScan;
    document.getElementById("bs-p3-demo-vuln").onclick = function () {
      var sample =
        "#include <stdio.h>\n" +
        "#include <string.h>\n" +
        "int main() {\n" +
        "  char buf[32], msg[64];\n" +
        "  char password[] = \"SuperSecret99\";\n" +
        "  gets(buf);\n" +
        "  strcpy(msg, buf);\n" +
        "  printf(msg);\n" +
        "  scanf(\"%s\", buf);\n" +
        "  // SELECT * FROM users WHERE name = \" + buf\n" +
        "  system(buf);\n" +
        "  return 0;\n" +
        "}\n";
      setEditorValue(sample);
      document.getElementById("bs-p3-lang").value = "c";
      runSecurityScan();
    };

    /* Wire DSA sub-tabs */
    var dTabs = dock.querySelectorAll("[data-p3-dsa]");
    for (var d = 0; d < dTabs.length; d++) {
      dTabs[d].onclick = function () { activeDsa = this.getAttribute("data-p3-dsa"); renderDsaPane(); };
    }

    /* Wire Tracer */
    var trSrc = document.getElementById("bs-p3-tr-src");
    trSrc.value = TRACER_PRESETS.cpp_sum.code;
    function runTraceNow(forceLang) {
      clearInterval(tracePlayTimer); tracePlayTimer = null;
      var playBtn = document.getElementById("bs-p3-tr-play");
      if (playBtn) playBtn.textContent = "PLAY";
      traceFrames = buildTrace(trSrc.value, forceLang || detectLang(trSrc.value));
      traceIdx = 0;
      renderTracer();
    }
    var tpBtns = dock.querySelectorAll("[data-p3-tp]");
    for (var tp = 0; tp < tpBtns.length; tp++) {
      tpBtns[tp].onclick = function () {
        var pr = TRACER_PRESETS[this.getAttribute("data-p3-tp")];
        trSrc.value = pr.code;
        runTraceNow(pr.lang);
      };
    }
    document.getElementById("bs-p3-tr-load").onclick = function () {
      var ed = getEditorValue();
      if (ed && ed.trim()) trSrc.value = ed;
      runTraceNow();
    };
    document.getElementById("bs-p3-tr-run").onclick = function () { runTraceNow(); };
    document.getElementById("bs-p3-tr-back").onclick = function () { if (traceIdx > 0) { traceIdx--; renderTracer(); } };
    document.getElementById("bs-p3-tr-next").onclick = function () { if (traceIdx < traceFrames.length - 1) { traceIdx++; renderTracer(); } };
    document.getElementById("bs-p3-tr-rst").onclick = function () { clearInterval(tracePlayTimer); tracePlayTimer = null; traceIdx = 0; renderTracer(); };
    document.getElementById("bs-p3-tr-play").onclick = function () {
      var b = this;
      if (tracePlayTimer) { clearInterval(tracePlayTimer); tracePlayTimer = null; b.textContent = "PLAY"; return; }
      if (!traceFrames.length) runTraceNow();
      b.textContent = "PAUSE";
      tracePlayTimer = setInterval(function () {
        if (traceIdx < traceFrames.length - 1) { traceIdx++; renderTracer(); }
        else { clearInterval(tracePlayTimer); tracePlayTimer = null; b.textContent = "PLAY"; }
      }, 520);
    };

    /* Wire Quiz categories */
    var qCats = dock.querySelectorAll("[data-p3-qcat]");
    for (var qc = 0; qc < qCats.length; qc++) {
      qCats[qc].onclick = function () {
        activeQuizCat = this.getAttribute("data-p3-qcat");
        curQIdx = 0;
        for (var x = 0; x < qCats.length; x++) qCats[x].classList.remove("active");
        this.classList.add("active");
        renderQuizPane();
      };
    }

    /* Hook live editor typing */
    document.addEventListener("input", function (e) {
      if (e.target && e.target.closest && e.target.closest("[data-bs-p3]")) return;
      scheduleScan();
    });
    var cm = getCodeMirror();
    if (cm && typeof cm.on === "function") cm.on("change", scheduleScan);
    document.addEventListener("click", function (e) {
      var b = e.target && e.target.closest ? e.target.closest("button, [role='tab']") : null;
      if (b && !(b.closest && b.closest("[data-bs-p3]"))) setTimeout(scheduleScan, 160);
    });

    runSecurityScan();
    runTraceNow("cpp");
    renderDsaPane();
    renderQuizPane();
  }

  function boot() {
    injectStyles();
    mountUi();
    setTimeout(runSecurityScan, 450);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
  window.addEventListener("load", function () { setTimeout(boot, 200); });
})();