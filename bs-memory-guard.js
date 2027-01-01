/* BlackStroke v5.5.2 - Isolated Persistent Memory for Code Mode (C++/etc.) vs + Web Mode */
(function () {
  "use strict";

  var CODE_MEM_KEY = "bs_code_memory_v1";
  var WEB_MEM_KEY  = "bs_web_sandbox_v1";

  var STARTERS = {
    cpp: "#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << \"Hello, BlackStroke!\" << endl;\n    return 0;\n}\n",
    c:   "#include <stdio.h>\n\nint main() {\n    printf(\"Hello, BlackStroke!\\n\");\n    return 0;\n}\n",
    py:  "print(\"Hello, BlackStroke!\")\n",
    java:"public class Main {\n    public static void main(String[] args) {\n        System.out.println(\"Hello, BlackStroke!\");\n    }\n}\n",
    sql: "SELECT 'Hello, BlackStroke!' AS status;\n",
    sh:  "#!/bin/bash\necho \"Hello, BlackStroke!\"\n",
    js:  "console.log(\"Hello, BlackStroke!\");\n"
  };

  var st = {
    inited: false,
    booted: false,
    enteringWeb: false,
    closingWeb: false,
    restoring: false,
    enterTimer: null,
    returnTab: "main.cpp"
  };

  function norm(s) {
    return String(s || "").replace(/\r\n/g, "\n").trim();
  }

  function getExt(name) {
    var m = String(name || "").trim().toLowerCase().match(/\.([a-z0-9]+)$/);
    return m ? m[1] : "";
  }

  function isNonWebExt(name) {
    var e = getExt(name);
    return /^(cpp|cc|cxx|c|h|hpp|py|java|sql|sh|bash|rs|go|php|rb|kt)$/.test(e);
  }

  function getStarterForTab(name) {
    var e = getExt(name);
    if (e === "cpp" || e === "cc" || e === "cxx" || e === "hpp") return STARTERS.cpp;
    if (e === "c" || e === "h") return STARTERS.c;
    if (e === "py") return STARTERS.py;
    if (e === "java") return STARTERS.java;
    if (e === "sql") return STARTERS.sql;
    if (e === "sh" || e === "bash") return STARTERS.sh;
    return STARTERS.cpp;
  }

  function readCodeMem() {
    try {
      var raw = localStorage.getItem(CODE_MEM_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object" && parsed.files && typeof parsed.files === "object") {
          return parsed;
        }
      }
    } catch (e) {}
    return { v: 1, activeTab: "main.cpp", files: {} };
  }

  function writeCodeMem(mem) {
    try {
      localStorage.setItem(CODE_MEM_KEY, JSON.stringify(mem));
    } catch (e) {}
  }

  function getWebFilesMap() {
    var ws = window.__bsWebSandbox;
    if (ws && ws.files && typeof ws.files === "object") return ws.files;
    try {
      var raw = localStorage.getItem(WEB_MEM_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") return parsed;
      }
    } catch (e) {}
    return {};
  }

  function isWebActive() {
    var panel = document.getElementById("bs-ws-output-panel");
    return !!(panel && panel.classList.contains("bs-ws-show"));
  }

  function getActiveWebTabName() {
    var onBtn = document.querySelector("#bs-ws-tabs-bar .bs-ws-tab.bs-ws-on");
    if (onBtn) {
      var n = (onBtn.textContent || "").trim();
      if (n) return n;
    }
    return "index.html";
  }

  function isControlTabLabel(txt) {
    var t = String(txt || "").replace(/\s+/g, " ").trim().toLowerCase();
    return !t || /^(\+\s*new|\+\s*web|[×x✕]?\s*back|web|new)$/.test(t);
  }

  function cleanTabName(txt) {
    return String(txt || "").replace(/[×✕]/g, "").replace(/\s+/g, " ").trim();
  }

  function getActiveHostTabName() {
    var selectors = [
      "#tabBar .active",
      "#tabBar .tab-btn.active",
      "#tabBar .tab-active",
      "#tabBar [aria-selected='true']",
      "#tabBar [data-active='true']"
    ];
    for (var s = 0; s < selectors.length; s++) {
      var el = document.querySelector(selectors[s]);
      if (el) {
        var nm = cleanTabName(el.textContent);
        if (nm && !isControlTabLabel(nm)) return nm;
      }
    }
    var btns = document.querySelectorAll("#tabBar button, #tabBar .tab-btn");
    for (var i = 0; i < btns.length; i++) {
      var t = cleanTabName(btns[i].textContent);
      if (t && !isControlTabLabel(t) && /\.[a-z0-9]{1,8}$/i.test(t)) return t;
    }
    var mem = readCodeMem();
    return mem.activeTab || st.returnTab || "main.cpp";
  }

  function isLeakedIntoNativeTab(tabName, text) {
    if (!isNonWebExt(tabName)) return false;
    var n = norm(text);
    if (!n) return false;
    if (n.indexOf("BLACKSTROKE // WEB SANDBOX") >= 0) return true;
    var wf = getWebFilesMap();
    var keys = Object.keys(wf);
    for (var i = 0; i < keys.length; i++) {
      var wVal = norm(wf[keys[i]]);
      if (wVal && wVal === n) return true;
    }
    return false;
  }

  function saveHostTab(tabName, code) {
    if (!tabName || isControlTabLabel(tabName)) return;
    var mem = readCodeMem();
    mem.activeTab = tabName;
    mem.files[tabName] = String(code == null ? "" : code);
    writeCodeMem(mem);
  }

  function flushWebMemory() {
    if (!isWebActive()) return;
    var ta = document.getElementById("codeInput");
    var ws = window.__bsWebSandbox;
    if (!ta || !ws || !ws.files || typeof ws.files !== "object") return;
    var activeWeb = getActiveWebTabName();
    ws.files[activeWeb] = ta.value;
    try {
      localStorage.setItem(WEB_MEM_KEY, JSON.stringify(ws.files));
    } catch (e) {}
  }

  function snapshotHostBeforeWeb() {
    if (isWebActive() || st.enteringWeb) return;
    var ta = document.getElementById("codeInput");
    if (!ta) return;
    var tab = getActiveHostTabName();
    st.returnTab = tab;
    if (!isLeakedIntoNativeTab(tab, ta.value)) {
      saveHostTab(tab, ta.value);
    }
    st.enteringWeb = true;
    clearTimeout(st.enterTimer);
    st.enterTimer = setTimeout(function () { st.enteringWeb = false; }, 600);
  }

  function restoreActiveHostTab(tabName, dispatchEv) {
    var ta = document.getElementById("codeInput");
    if (!ta) return;
    var tab = tabName || st.returnTab || getActiveHostTabName() || "main.cpp";
    var mem = readCodeMem();
    var target = (typeof mem.files[tab] === "string" && !isLeakedIntoNativeTab(tab, mem.files[tab]))
      ? mem.files[tab]
      : null;

    if (target === null && isLeakedIntoNativeTab(tab, ta.value)) {
      target = getStarterForTab(tab);
      mem.files[tab] = target;
      mem.activeTab = tab;
      writeCodeMem(mem);
    }

    if (target === null) return;
    if (ta.value === target && !isLeakedIntoNativeTab(tab, ta.value)) return;

    st.restoring = true;
    ta.value = target;
    try {
      if (dispatchEv !== false) {
        ta.dispatchEvent(new Event("input", { bubbles: true }));
      }
    } catch (e) {}
    st.restoring = false;
  }

  function wrapWebSandbox(ws) {
    if (!ws || ws.__bsMemGuarded) return;
    ws.__bsMemGuarded = true;

    if (typeof ws.open === "function") {
      var origOpen = ws.open;
      ws.open = function () {
        if (!isWebActive() && !st.enteringWeb) {
          snapshotHostBeforeWeb();
        }
        var res = origOpen.apply(this, arguments);
        clearTimeout(st.enterTimer);
        st.enteringWeb = false;
        return res;
      };
    }

    if (typeof ws.close === "function") {
      var origClose = ws.close;
      ws.close = function () {
        flushWebMemory();
        st.closingWeb = true;
        var res = origClose.apply(this, arguments);
        st.closingWeb = false;
        restoreActiveHostTab(st.returnTab || getActiveHostTabName(), true);
        // Catch any delayed async write from host/sandbox that re-inserts leaked HTML
        setTimeout(function () {
          var ta = document.getElementById("codeInput");
          if (!ta || isWebActive()) return;
          var t = st.returnTab || getActiveHostTabName();
          if (isLeakedIntoNativeTab(t, ta.value)) {
            restoreActiveHostTab(t, true);
          }
        }, 45);
        return res;
      };
    }
  }

  function healOnBoot() {
    if (st.booted || isWebActive()) return;
    var ta = document.getElementById("codeInput");
    if (!ta) return;
    st.booted = true;

    var tab = getActiveHostTabName();
    st.returnTab = tab;
    var mem = readCodeMem();
    var hasShareHash = /#bs=/.test(location.hash || "");

    if (isLeakedIntoNativeTab(tab, ta.value)) {
      restoreActiveHostTab(tab, true);
      return;
    }

    if (!hasShareHash && !ta.value.trim() && typeof mem.files[tab] === "string" && mem.files[tab].trim()) {
      restoreActiveHostTab(tab, true);
      return;
    }

    if (!hasShareHash) {
      saveHostTab(tab, ta.value);
    }
  }

  function onHostInput() {
    if (st.restoring || st.enteringWeb || st.closingWeb || isWebActive()) return;
    var ta = document.getElementById("codeInput");
    if (!ta) return;
    var tab = getActiveHostTabName();
    st.returnTab = tab;
    saveHostTab(tab, ta.value);
  }

  function onDocClickCapture(ev) {
    var btn = ev.target && ev.target.closest ? ev.target.closest("button") : null;
    if (!btn) return;
    var raw = (btn.textContent || "").replace(/\s+/g, " ").trim();

    // Clicking "+ Web" -> snapshot native tab BEFORE sandbox swaps textarea
    if (btn.closest("#tabBar") && /^\+?\s*web$/i.test(raw)) {
      snapshotHostBeforeWeb();
      return;
    }

    // Clicking "× Back" -> flush Web Mode edits to bs_web_sandbox_v1 before exit
    if (/^[×x✕]?\s*back$/i.test(raw) && isWebActive()) {
      flushWebMemory();
      setTimeout(function () {
        var ta = document.getElementById("codeInput");
        if (!ta || isWebActive()) return;
        var t = st.returnTab || getActiveHostTabName();
        if (isLeakedIntoNativeTab(t, ta.value)) {
          restoreActiveHostTab(t, true);
        }
      }, 60);
      return;
    }

    // Clicking a native tab inside #tabBar -> save outgoing tab & guard incoming tab
    if (btn.closest("#tabBar") && !isWebActive() && !/^\+?\s*new$/i.test(raw)) {
      var taNow = document.getElementById("codeInput");
      if (taNow) {
        var prev = getActiveHostTabName();
        if (!isLeakedIntoNativeTab(prev, taNow.value)) saveHostTab(prev, taNow.value);
      }
      setTimeout(function () {
        var taNext = document.getElementById("codeInput");
        if (!taNext || isWebActive()) return;
        var nextTab = getActiveHostTabName();
        st.returnTab = nextTab;
        if (isLeakedIntoNativeTab(nextTab, taNext.value)) {
          restoreActiveHostTab(nextTab, true);
        } else {
          saveHostTab(nextTab, taNext.value);
        }
      }, 40);
    }
  }

  function mount(attempt) {
    if (st.inited) return;
    var ta = document.getElementById("codeInput");
    var ws = window.__bsWebSandbox;
    if (!ta || !ws) {
      if ((attempt || 0) < 25) setTimeout(function () { mount((attempt || 0) + 1); }, 160);
      return;
    }
    st.inited = true;

    wrapWebSandbox(ws);
    ta.addEventListener("input", onHostInput, false);
    document.addEventListener("click", onDocClickCapture, true);
    window.addEventListener("beforeunload", function () {
      if (isWebActive()) flushWebMemory();
      else {
        var tab = getActiveHostTabName();
        if (!isLeakedIntoNativeTab(tab, ta.value)) saveHostTab(tab, ta.value);
      }
    });

    healOnBoot();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { setTimeout(function () { mount(0); }, 60); });
  } else {
    setTimeout(function () { mount(0); }, 60);
  }
  window.addEventListener("load", function () { setTimeout(function () { mount(0); }, 200); });
})();