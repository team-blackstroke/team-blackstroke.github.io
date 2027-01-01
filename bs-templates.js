/* BlackStroke v5.6 - Starter Templates & Custom Snippet Library (Alt+T) */
(function () {
  "use strict";

  var CUSTOM_KEY = "bs_custom_templates_v1";
  var WEB_KEY = "bs_web_sandbox_v1";
  var SCRIPT_CLOSE = "<" + "/script>";

  var BUILTIN = [
    {
      id: "cpp-fast",
      cat: "cpp",
      mode: "code",
      badge: "C++",
      title: "C++ Fast I/O Starter",
      desc: "Portable competitive programming & problem-solving skeleton.",
      code: "#include <iostream>\n#include <vector>\n#include <algorithm>\nusing namespace std;\n\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n\n    vector<int> nums = {5, 2, 9, 1, 7};\n    sort(nums.begin(), nums.end());\n\n    for (int x : nums) cout << x << \" \";\n    cout << \"\\n\";\n    return 0;\n}\n"
    },
    {
      id: "cpp-bsearch",
      cat: "cpp",
      mode: "code",
      badge: "C++",
      title: "Binary Search Walkthrough",
      desc: "Iterative O(log n) binary search on a sorted vector.",
      code: "#include <iostream>\n#include <vector>\nusing namespace std;\n\nint binarySearch(const vector<int>& a, int target) {\n    int l = 0, r = (int)a.size() - 1;\n    while (l <= r) {\n        int mid = l + (r - l) / 2;\n        if (a[mid] == target) return mid;\n        if (a[mid] < target) l = mid + 1;\n        else r = mid - 1;\n    }\n    return -1;\n}\n\nint main() {\n    vector<int> a = {3, 8, 12, 19, 27, 42};\n    int idx = binarySearch(a, 19);\n    cout << \"Found at index: \" << idx << \"\\n\";\n    return 0;\n}\n"
    },
    {
      id: "cpp-stack-queue",
      cat: "cpp",
      mode: "code",
      badge: "C++",
      title: "DSA Stack & Queue",
      desc: "LIFO stack vs FIFO queue comparison using STL.",
      code: "#include <iostream>\n#include <stack>\n#include <queue>\nusing namespace std;\n\nint main() {\n    stack<int> st;\n    queue<int> q;\n    for (int x : {10, 20, 30}) {\n        st.push(x);\n        q.push(x);\n    }\n\n    cout << \"Stack (LIFO): \";\n    while (!st.empty()) { cout << st.top() << \" \"; st.pop(); }\n    cout << \"\\nQueue (FIFO): \";\n    while (!q.empty()) { cout << q.front() << \" \"; q.pop(); }\n    cout << \"\\n\";\n    return 0;\n}\n"
    },
    {
      id: "cpp-ll",
      cat: "cpp",
      mode: "code",
      badge: "C++",
      title: "Singly Linked List",
      desc: "Node struct with head insertion, print, and clean delete.",
      code: "#include <iostream>\nusing namespace std;\n\nstruct Node {\n    int val;\n    Node* next;\n    Node(int v, Node* n = nullptr) : val(v), next(n) {}\n};\n\nint main() {\n    Node* head = nullptr;\n    for (int x : {3, 2, 1}) head = new Node(x, head);\n\n    for (Node* cur = head; cur; cur = cur->next) {\n        cout << cur->val << (cur->next ? \" -> \" : \" -> NULL\\n\");\n    }\n    while (head) {\n        Node* tmp = head;\n        head = head->next;\n        delete tmp;\n    }\n    return 0;\n}\n"
    },
    {
      id: "c-ptr",
      cat: "cpp",
      mode: "code",
      badge: "C",
      title: "C Pointers & Structs",
      desc: "Classic C pointer dereferencing and struct mutation.",
      code: "#include <stdio.h>\n\ntypedef struct {\n    char name[24];\n    int score;\n} Player;\n\nvoid addBonus(Player *p, int pts) {\n    p->score += pts;\n}\n\nint main(void) {\n    Player p = {\"Operative\", 100};\n    addBonus(&p, 50);\n    printf(\"%s score: %d\\n\", p.name, p.score);\n    return 0;\n}\n"
    },
    {
      id: "py-basics",
      cat: "py",
      mode: "code",
      badge: "Python",
      title: "Python Basics Lab",
      desc: "Variables, lists, loops, dicts, and functions starter.",
      code: "def summarize(scores):\n    return sum(scores), round(sum(scores) / len(scores), 1)\n\nitems = [\"crypto\", \"web\", \"forensics\", \"rev\"]\nscores = [85, 92, 78, 95]\n\ntotal, avg = summarize(scores)\nfor name, sc in zip(items, scores):\n    print(f\"{name:10s} -> {sc}\")\nprint(f\"Total: {total} | Avg: {avg}\")\n"
    },
    {
      id: "py-xor",
      cat: "py",
      mode: "code",
      badge: "Python",
      title: "XOR Cipher Helper (CTF)",
      desc: "Single-byte XOR encode/decode snippet for CTF warmups.",
      code: "def xor_bytes(data: bytes, key: int) -> bytes:\n    return bytes(b ^ key for b in data)\n\nmsg = b\"BLACKSTROKE_FLAG\"\nkey = 0x42\nenc = xor_bytes(msg, key)\nprint(\"Hex :\", enc.hex())\nprint(\"Dec :\", xor_bytes(enc, key).decode())\n"
    },
    {
      id: "py-regex",
      cat: "py",
      mode: "code",
      badge: "Python",
      title: "Regex IP & Token Extractor",
      desc: "Extract IPv4 addresses and flag-style tokens from sample text.",
      code: "import re\n\nlog = \"\"\"\n2026-12-30 src=192.168.1.10 status=200\n2026-12-30 src=10.0.4.22 note=CTF{demo_match}\n\"\"\"\n\nips = re.findall(r\"\\b\\d{1,3}(?:\\.\\d{1,3}){3}\\b\", log)\ntokens = re.findall(r\"CTF\\{[^}]+\\}\", log)\nprint(\"IPs   :\", ips)\nprint(\"Tokens:\", tokens)\n"
    },
    {
      id: "web-card",
      cat: "web",
      mode: "web",
      badge: "Web 3-File",
      title: "Neon Profile Card",
      desc: "Dark crimson bio card with live status toggle button.",
      files: {
        "index.html": "<!DOCTYPE html>\n<html lang=\"en\">\n<head>\n  <meta charset=\"UTF-8\">\n  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">\n  <title>Neon Card</title>\n  <link rel=\"stylesheet\" href=\"style.css\">\n</head>\n<body>\n  <main class=\"card\">\n    <span class=\"tag\">ONLINE</span>\n    <h1>BLACKSTROKE</h1>\n    <p>Cybersecurity &amp; Software Studio</p>\n    <button id=\"pingBtn\">Send Ping (0)</button>\n  </main>\n  <script src=\"script.js\">" + SCRIPT_CLOSE + "\n</body>\n</html>\n",
        "style.css": "* { box-sizing: border-box; margin: 0; }\nbody {\n  min-height: 100vh;\n  display: grid;\n  place-items: center;\n  background: #0a060a;\n  color: #f8fafc;\n  font-family: Consolas, monospace;\n}\n.card {\n  width: min(320px, 90vw);\n  padding: 24px;\n  border-radius: 12px;\n  border: 1px solid rgba(255,45,85,.5);\n  background: #140c14;\n  box-shadow: 0 18px 45px rgba(255,45,85,.18);\n}\n.tag {\n  font-size: 10px;\n  letter-spacing: .12em;\n  color: #34d399;\n}\nh1 { font-size: 20px; margin: 8px 0 6px; letter-spacing: .08em; }\np { font-size: 12px; color: #94a3b8; margin-bottom: 16px; }\nbutton {\n  width: 100%;\n  padding: 10px;\n  border: 0;\n  border-radius: 6px;\n  background: #ff2d55;\n  color: #fff;\n  font: inherit;\n  font-weight: 700;\n  cursor: pointer;\n}\nbutton:hover { background: #ff476a; }\n",
        "script.js": "let pings = 0;\nconst btn = document.getElementById(\"pingBtn\");\nbtn.addEventListener(\"click\", () => {\n  pings++;\n  btn.textContent = `Send Ping (${pings})`;\n  console.log(\"Ping #\" + pings + \" sent\");\n});\n"
      }
    },
    {
      id: "web-timer",
      cat: "web",
      mode: "web",
      badge: "Web 3-File",
      title: "Focus Countdown Timer",
      desc: "Start / Pause / Reset 25-minute timer with live progress bar.",
      files: {
        "index.html": "<!DOCTYPE html>\n<html lang=\"en\">\n<head>\n  <meta charset=\"UTF-8\">\n  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">\n  <title>Timer</title>\n  <link rel=\"stylesheet\" href=\"style.css\">\n</head>\n<body>\n  <main class=\"box\">\n    <p class=\"lbl\">SPRINT TIMER</p>\n    <div id=\"clock\">15:00</div>\n    <div class=\"bar\"><div id=\"fill\"></div></div>\n    <div class=\"row\">\n      <button id=\"start\">Start</button>\n      <button id=\"reset\" class=\"ghost\">Reset</button>\n    </div>\n  </main>\n  <script src=\"script.js\">" + SCRIPT_CLOSE + "\n</body>\n</html>\n",
        "style.css": "body {\n  margin: 0; min-height: 100vh; display: grid; place-items: center;\n  background: #090609; color: #fff; font-family: Consolas, monospace;\n}\n.box { width: 290px; padding: 22px; border-radius: 12px; border: 1px solid #33202a; background: #120b12; text-align: center; }\n.lbl { margin: 0; font-size: 10px; letter-spacing: .16em; color: #ff5f7e; }\n#clock { font-size: 46px; font-weight: 700; margin: 12px 0; }\n.bar { height: 6px; border-radius: 99px; background: #221622; overflow: hidden; margin-bottom: 16px; }\n#fill { width: 100%; height: 100%; background: #ff2d55; transition: width .25s linear; }\n.row { display: flex; gap: 8px; }\nbutton { flex: 1; padding: 9px; border-radius: 6px; border: 0; background: #ff2d55; color: #fff; font: inherit; font-weight: 700; cursor: pointer; }\nbutton.ghost { background: transparent; border: 1px solid #44313d; color: #cbd5e1; }\n",
        "script.js": "const TOTAL = 15 * 60;\nlet left = TOTAL, id = null;\nconst clock = document.getElementById(\"clock\");\nconst fill = document.getElementById(\"fill\");\nconst start = document.getElementById(\"start\");\nfunction draw() {\n  const m = String(Math.floor(left / 60)).padStart(2, \"0\");\n  const s = String(left % 60).padStart(2, \"0\");\n  clock.textContent = m + \":\" + s;\n  fill.style.width = ((left / TOTAL) * 100) + \"%\";\n}\nstart.onclick = () => {\n  if (id) { clearInterval(id); id = null; start.textContent = \"Start\"; return; }\n  start.textContent = \"Pause\";\n  id = setInterval(() => { if (left > 0) { left--; draw(); } else { clearInterval(id); id = null; } }, 1000);\n};\ndocument.getElementById(\"reset\").onclick = () => { clearInterval(id); id = null; left = TOTAL; start.textContent = \"Start\"; draw(); };\ndraw();\n"
      }
    },
    {
      id: "web-quiz",
      cat: "web",
      mode: "web",
      badge: "Web 3-File",
      title: "Interactive Mini Quiz",
      desc: "3-question cyber & ports quiz with instant score feedback.",
      files: {
        "index.html": "<!DOCTYPE html>\n<html lang=\"en\">\n<head>\n  <meta charset=\"UTF-8\">\n  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">\n  <title>Mini Quiz</title>\n  <link rel=\"stylesheet\" href=\"style.css\">\n</head>\n<body>\n  <main class=\"qbox\">\n    <div id=\"meta\"></div>\n    <h2 id=\"q\"></h2>\n    <div id=\"opts\"></div>\n  </main>\n  <script src=\"script.js\">" + SCRIPT_CLOSE + "\n</body>\n</html>\n",
        "style.css": "body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #090609; color: #f8fafc; font-family: Consolas, monospace; }\n.qbox { width: min(340px, 92vw); padding: 20px; border-radius: 12px; border: 1px solid #ff2d5566; background: #120b12; }\n#meta { font-size: 10px; letter-spacing: .12em; color: #ff5f7e; margin-bottom: 8px; }\nh2 { font-size: 14px; margin: 0 0 14px; line-height: 1.4; }\n#opts { display: grid; gap: 8px; }\nbutton { text-align: left; padding: 9px 12px; border-radius: 6px; border: 1px solid #33222e; background: #1a111a; color: #e2e8f0; font: inherit; font-size: 12px; cursor: pointer; }\nbutton:hover { border-color: #ff2d55; background: #261420; }\n",
        "script.js": "const Q = [\n  { q: \"Default HTTPS port?\", o: [\"22\", \"80\", \"443\", \"3306\"], a: 2 },\n  { q: \"Default SSH port?\", o: [\"21\", \"22\", \"25\", \"53\"], a: 1 },\n  { q: \"HTTP status for Not Found?\", o: [\"200\", \"301\", \"403\", \"404\"], a: 3 }\n];\nlet i = 0, score = 0;\nconst meta = document.getElementById(\"meta\"), qEl = document.getElementById(\"q\"), opts = document.getElementById(\"opts\");\nfunction show() {\n  opts.innerHTML = \"\";\n  if (i >= Q.length) {\n    meta.textContent = \"DONE\";\n    qEl.textContent = `Score: ${score}/${Q.length}`;\n    const r = document.createElement(\"button\"); r.textContent = \"Play Again\";\n    r.onclick = () => { i = 0; score = 0; show(); }; opts.appendChild(r); return;\n  }\n  meta.textContent = `QUESTION ${i + 1}/${Q.length}`;\n  qEl.textContent = Q[i].q;\n  Q[i].o.forEach((txt, idx) => {\n    const b = document.createElement(\"button\"); b.textContent = txt;\n    b.onclick = () => { if (idx === Q[i].a) score++; i++; show(); };\n    opts.appendChild(b);\n  });\n}\nshow();\n"
      }
    },
    {
      id: "web-tasks",
      cat: "web",
      mode: "web",
      badge: "Web 3-File",
      title: "Quick Task Tracker",
      desc: "Minimal checklist app with add, toggle done, and delete.",
      files: {
        "index.html": "<!DOCTYPE html>\n<html lang=\"en\">\n<head>\n  <meta charset=\"UTF-8\">\n  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">\n  <title>Tasks</title>\n  <link rel=\"stylesheet\" href=\"style.css\">\n</head>\n<body>\n  <main class=\"app\">\n    <h1>TASKS</h1>\n    <form id=\"f\"><input id=\"inp\" placeholder=\"Add task...\"><button>+</button></form>\n    <ul id=\"list\"></ul>\n  </main>\n  <script src=\"script.js\">" + SCRIPT_CLOSE + "\n</body>\n</html>\n",
        "style.css": "body { margin: 0; padding: 20px; background: #090609; color: #f8fafc; font-family: Consolas, monospace; }\n.app { max-width: 340px; margin: 0 auto; padding: 18px; border-radius: 10px; border: 1px solid #33202a; background: #120b12; }\nh1 { margin: 0 0 12px; font-size: 13px; letter-spacing: .16em; color: #ff5f7e; }\nform { display: flex; gap: 6px; margin-bottom: 12px; }\ninput { flex: 1; padding: 8px; border-radius: 6px; border: 1px solid #33202a; background: #0a060a; color: #fff; font: inherit; font-size: 12px; }\nbutton { padding: 8px 12px; border-radius: 6px; border: 0; background: #ff2d55; color: #fff; font: inherit; font-weight: 700; cursor: pointer; }\nul { list-style: none; padding: 0; margin: 0; display: grid; gap: 6px; }\nli { display: flex; justify-content: space-between; align-items: center; padding: 7px 9px; border-radius: 6px; background: #1a111a; font-size: 12px; cursor: pointer; }\nli.done span { text-decoration: line-through; color: #64748b; }\nli b { color: #ff5f7e; padding-left: 8px; }\n",
        "script.js": "const f = document.getElementById(\"f\"), inp = document.getElementById(\"inp\"), list = document.getElementById(\"list\");\nfunction add(text) {\n  const li = document.createElement(\"li\");\n  const sp = document.createElement(\"span\"); sp.textContent = text;\n  const del = document.createElement(\"b\"); del.textContent = \"x\";\n  li.onclick = (e) => { if (e.target === del) li.remove(); else li.classList.toggle(\"done\"); };\n  li.append(sp, del); list.appendChild(li);\n}\nf.onsubmit = (e) => { e.preventDefault(); const v = inp.value.trim(); if (v) { add(v); inp.value = \"\"; } };\nadd(\"Push BlackStroke Studio\");\n"
      }
    },
    {
      id: "sql-lab",
      cat: "cyber",
      mode: "code",
      badge: "SQL",
      title: "SQL Schema & Query Demo",
      desc: "CREATE TABLE, INSERT, and filtered SELECT starter.",
      code: "CREATE TABLE scores (\n    id INT PRIMARY KEY,\n    handle VARCHAR(32),\n    pts INT\n);\n\nINSERT INTO scores VALUES (1, 'AMRajput', 950);\nINSERT INTO scores VALUES (2, 'Alpha', 820);\nINSERT INTO scores VALUES (3, 'Cipher', 910);\n\nSELECT handle, pts\nFROM scores\nWHERE pts >= 850\nORDER BY pts DESC;\n"
    },
    {
      id: "bash-info",
      cat: "cyber",
      mode: "code",
      badge: "Bash",
      title: "Bash Quick Enum Script",
      desc: "Safe local system check script template.",
      code: "#!/bin/bash\n# Quick local environment summary\necho \"=== USER ===\" && whoami\necho \"=== HOST ===\" && hostname\necho \"=== DIR  ===\" && pwd\necho \"=== FILES ===\" && ls -la\n"
    }
  ];

  var TABS = [
    { id: "all", label: "All" },
    { id: "cpp", label: "C++ / C" },
    { id: "py", label: "Python" },
    { id: "web", label: "+ Web" },
    { id: "cyber", label: "SQL / Bash" },
    { id: "custom", label: "My Saved" }
  ];

  var st = {
    inited: false,
    cat: "all",
    query: "",
    overlay: null,
    grid: null,
    tabsEl: null,
    saveBar: null,
    saveInput: null,
    toastTimer: null
  };

  function escHtml(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function isWebActive() {
    var op = document.getElementById("bs-ws-output-panel");
    return !!(op && op.classList.contains("bs-ws-show"));
  }

  function loadCustom() {
    try {
      var raw = localStorage.getItem(CUSTOM_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function saveCustom(list) {
    try { localStorage.setItem(CUSTOM_KEY, JSON.stringify(list)); } catch (e) {}
  }

  function toast(msg, undoFn) {
    var el = document.getElementById("bs-tpl-toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "bs-tpl-toast";
      document.body.appendChild(el);
    }
    el.innerHTML = "<span>" + escHtml(msg) + "</span>";
    if (typeof undoFn === "function") {
      var ub = document.createElement("button");
      ub.type = "button";
      ub.className = "bs-tpl-action";
      ub.textContent = "Undo";
      ub.onclick = function () {
        el.classList.remove("bs-tpl-show");
        undoFn();
      };
      el.appendChild(ub);
    }
    el.classList.add("bs-tpl-show");
    clearTimeout(st.toastTimer);
    st.toastTimer = setTimeout(function () { el.classList.remove("bs-tpl-show"); }, undoFn ? 5500 : 2800);
  }

  function setWebFiles(filesMap) {
    var ws = window.__bsWebSandbox;
    try { localStorage.setItem(WEB_KEY, JSON.stringify(filesMap)); } catch (e) {}
    if (ws && ws.files && typeof ws.files === "object") {
      Object.keys(ws.files).forEach(function (k) { delete ws.files[k]; });
      Object.keys(filesMap).forEach(function (k) { ws.files[k] = String(filesMap[k] || ""); });
      ws.open();
      setTimeout(function () {
        var tabs = document.querySelectorAll("#bs-ws-tabs-bar .bs-ws-tab");
        for (var i = 0; i < tabs.length; i++) {
          if ((tabs[i].textContent || "").trim() === "index.html" && !tabs[i].classList.contains("bs-ws-on")) {
            tabs[i].click();
            break;
          }
        }
        if (ws.run) ws.run();
      }, 65);
    }
  }

  function applyTemplate(tpl) {
    var ta = document.getElementById("codeInput");
    if (!ta) return;

    if (tpl.mode === "web" && tpl.files) {
      var prevRaw = null;
      try { prevRaw = localStorage.getItem(WEB_KEY); } catch (e) {}
      setWebFiles(tpl.files);
      closeModal();
      toast("Loaded " + tpl.title, prevRaw ? function () {
        try { setWebFiles(JSON.parse(prevRaw)); } catch (e) {}
      } : null);
      return;
    }

    var wasWeb = isWebActive();
    var ws = window.__bsWebSandbox;
    if (wasWeb && ws && ws.close) ws.close();

    // Wait briefly when exiting + Web so bs-memory-guard finishes restoring before we inject template
    setTimeout(function () {
      var prevCode = ta.value;
      ta.value = String(tpl.code || "");
      try { ta.dispatchEvent(new Event("input", { bubbles: true })); } catch (e) {}
      ta.focus();
      ta.setSelectionRange(0, 0);
      toast("Loaded " + tpl.title, prevCode ? function () {
        ta.value = prevCode;
        try { ta.dispatchEvent(new Event("input", { bubbles: true })); } catch (e) {}
      } : null);
    }, wasWeb ? 85 : 0);

    closeModal();
  }

  function badgeClass(cat) {
    if (cat === "web") return "bs-tpl-badge bs-tpl-bweb";
    if (cat === "py") return "bs-tpl-badge bs-tpl-bpy";
    if (cat === "cyber") return "bs-tpl-badge bs-tpl-bcyber";
    return "bs-tpl-badge";
  }

  function renderGrid() {
    if (!st.grid) return;
    var all = BUILTIN.concat(loadCustom());
    var q = st.query.trim().toLowerCase();
    var filtered = all.filter(function (t) {
      if (st.cat === "custom" && !t.custom) return false;
      if (st.cat !== "all" && st.cat !== "custom" && t.cat !== st.cat) return false;
      if (!q) return true;
      return (t.title + " " + t.desc + " " + t.badge).toLowerCase().indexOf(q) >= 0;
    });

    st.grid.innerHTML = "";
    if (!filtered.length) {
      var emp = document.createElement("div");
      emp.className = "bs-tpl-empty";
      emp.textContent = st.cat === "custom"
        ? "No saved templates yet. Click '+ Save Current' above to save your code or Web project."
        : "No templates match '" + st.query + "'.";
      st.grid.appendChild(emp);
      return;
    }

    filtered.forEach(function (tpl) {
      var card = document.createElement("div");
      card.className = "bs-tpl-card";
      card.innerHTML =
        "<div class='bs-tpl-ctop'><span class='" + badgeClass(tpl.cat) + "'>" + escHtml(tpl.badge) + "</span>" +
        (tpl.custom ? "<span style='font-size:9px;color:#64748b'>SAVED</span>" : "") + "</div>" +
        "<div class='bs-tpl-cname'>" + escHtml(tpl.title) + "</div>" +
        "<div class='bs-tpl-cdesc'>" + escHtml(tpl.desc) + "</div>";

      var foot = document.createElement("div");
      foot.className = "bs-tpl-cfoot";

      var loadBtn = document.createElement("button");
      loadBtn.type = "button";
      loadBtn.className = "bs-tpl-load";
      loadBtn.textContent = tpl.mode === "web" ? "Load in + Web" : "Load Template";
      loadBtn.onclick = function () { applyTemplate(tpl); };
      foot.appendChild(loadBtn);

      if (tpl.custom) {
        var delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "bs-tpl-del";
        delBtn.textContent = "Del";
        delBtn.onclick = function () {
          var next = loadCustom().filter(function (x) { return x.id !== tpl.id; });
          saveCustom(next);
          renderGrid();
          toast("Deleted " + tpl.title);
        };
        foot.appendChild(delBtn);
      }

      card.appendChild(foot);
      st.grid.appendChild(card);
    });
  }

  function renderTabs() {
    if (!st.tabsEl) return;
    st.tabsEl.innerHTML = "";
    TABS.forEach(function (tab) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "bs-tpl-tab" + (st.cat === tab.id ? " bs-tpl-on" : "");
      b.textContent = tab.label;
      b.onclick = function () {
        st.cat = tab.id;
        renderTabs();
        renderGrid();
      };
      st.tabsEl.appendChild(b);
    });
  }

  function openModal() {
    if (!st.overlay) buildModal();
    st.overlay.classList.add("bs-tpl-open");
    renderTabs();
    renderGrid();
  }

  function closeModal() {
    if (st.overlay) st.overlay.classList.remove("bs-tpl-open");
    if (st.saveBar) st.saveBar.classList.remove("bs-tpl-show");
  }

  function saveCurrentAsTemplate() {
    var name = (st.saveInput.value || "").trim();
    if (!name) {
      st.saveInput.focus();
      return;
    }
    var list = loadCustom();
    var ta = document.getElementById("codeInput");
    var ws = window.__bsWebSandbox;

    if (isWebActive() && ws && ws.files) {
      var copy = {};
      Object.keys(ws.files).forEach(function (k) { copy[k] = ws.files[k]; });
      list.unshift({
        id: "cust-" + Date.now(),
        cat: "web",
        mode: "web",
        badge: "Web Saved",
        title: name.slice(0, 42),
        desc: "Custom 3-file Web Sandbox project.",
        files: copy,
        custom: true
      });
    } else if (ta && ta.value.trim()) {
      var badgeEl = document.getElementById("langBadge");
      var bText = badgeEl ? badgeEl.textContent.replace(/^Detected:\s*/i, "").trim() : "Code";
      var catGuess = /python/i.test(bText) ? "py" : (/sql|bash|shell/i.test(bText) ? "cyber" : "cpp");
      list.unshift({
        id: "cust-" + Date.now(),
        cat: catGuess,
        mode: "code",
        badge: bText.slice(0, 12) || "Code",
        title: name.slice(0, 42),
        desc: "Saved snippet (" + ta.value.split("\n").length + " lines).",
        code: ta.value,
        custom: true
      });
    } else {
      toast("Editor is empty");
      return;
    }

    saveCustom(list.slice(0, 30));
    st.saveInput.value = "";
    st.saveBar.classList.remove("bs-tpl-show");
    st.cat = "custom";
    renderTabs();
    renderGrid();
    toast("Saved template: " + name);
  }

  function buildModal() {
    var ov = document.createElement("div");
    ov.id = "bs-tpl-overlay";
    ov.addEventListener("click", function (ev) {
      if (ev.target === ov) closeModal();
    });

    var modal = document.createElement("div");
    modal.id = "bs-tpl-modal";

    var head = document.createElement("div");
    head.id = "bs-tpl-head";
    head.innerHTML = "<div class='bs-tpl-title'>TEMPLATES &amp; STARTERS <small>ALT+T</small></div>";

    var hacts = document.createElement("div");
    hacts.className = "bs-tpl-hacts";

    var saveToggle = document.createElement("button");
    saveToggle.type = "button";
    saveToggle.className = "bs-tpl-action bs-tpl-primary";
    saveToggle.textContent = "+ Save Current";
    saveToggle.onclick = function () {
      st.saveBar.classList.toggle("bs-tpl-show");
      if (st.saveBar.classList.contains("bs-tpl-show")) st.saveInput.focus();
    };

    var closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "bs-tpl-action";
    closeBtn.textContent = "Close";
    closeBtn.onclick = closeModal;

    hacts.appendChild(saveToggle);
    hacts.appendChild(closeBtn);
    head.appendChild(hacts);

    var saveBar = document.createElement("div");
    saveBar.id = "bs-tpl-savebar";
    var saveInput = document.createElement("input");
    saveInput.type = "text";
    saveInput.id = "bs-tpl-save-name";
    saveInput.placeholder = "Name this template (e.g. My DFS Template)...";
    saveInput.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter") saveCurrentAsTemplate();
    });
    var saveGo = document.createElement("button");
    saveGo.type = "button";
    saveGo.className = "bs-tpl-action bs-tpl-primary";
    saveGo.textContent = "Save";
    saveGo.onclick = saveCurrentAsTemplate;
    saveBar.appendChild(saveInput);
    saveBar.appendChild(saveGo);

    var bar = document.createElement("div");
    bar.id = "bs-tpl-bar";
    var tabsEl = document.createElement("div");
    tabsEl.id = "bs-tpl-tabs";
    var search = document.createElement("input");
    search.type = "search";
    search.id = "bs-tpl-search";
    search.placeholder = "Search starters...";
    search.addEventListener("input", function () {
      st.query = search.value || "";
      renderGrid();
    });
    bar.appendChild(tabsEl);
    bar.appendChild(search);

    var grid = document.createElement("div");
    grid.id = "bs-tpl-grid";

    modal.appendChild(head);
    modal.appendChild(saveBar);
    modal.appendChild(bar);
    modal.appendChild(grid);
    ov.appendChild(modal);
    document.body.appendChild(ov);

    st.overlay = ov;
    st.grid = grid;
    st.tabsEl = tabsEl;
    st.saveBar = saveBar;
    st.saveInput = saveInput;
  }

  function findButtonSlot() {
    // Primary slot: right inside the PHASE 3 toolbar beside SEC AUDIT / DSA SANDBOX / STEP TRACER / BUG HUNT
    var btns = document.querySelectorAll("button");
    for (var i = 0; i < btns.length; i++) {
      var t = (btns[i].textContent || "").replace(/\s+/g, " ").trim().toUpperCase();
      if (t === "BUG HUNT" || t === "STEP TRACER" || t === "DSA SANDBOX" || /^SEC AUDIT/.test(t)) {
        return { parent: btns[i].parentElement, before: btns[i].parentElement.firstChild };
      }
    }
    // Fallback: CODE EDITOR card header before Detected badge
    var badge = document.getElementById("langBadge");
    if (badge && badge.parentElement) return { parent: badge.parentElement, before: badge };
    return null;
  }

  function mount(attempt) {
    if (st.inited) return;
    if (!document.getElementById("codeInput")) {
      if ((attempt || 0) < 20) setTimeout(function () { mount((attempt || 0) + 1); }, 180);
      return;
    }
    var slot = findButtonSlot();
    if (!slot || !slot.parent) {
      if ((attempt || 0) < 20) setTimeout(function () { mount((attempt || 0) + 1); }, 200);
      return;
    }
    st.inited = true;

    var btn = document.createElement("button");
    btn.type = "button";
    btn.id = "bs-tpl-btn";
    btn.title = "Open Starter Templates & Custom Snippets (Alt+T)";
    btn.innerHTML = "<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><rect x='3' y='3' width='7' height='7' rx='1'/><rect x='14' y='3' width='7' height='7' rx='1'/><rect x='3' y='14' width='7' height='7' rx='1'/><rect x='14' y='14' width='7' height='7' rx='1'/></svg><span>Templates</span>";
    btn.addEventListener("click", openModal);

    slot.parent.insertBefore(btn, slot.before);

    document.addEventListener("keydown", function (ev) {
      if (ev.altKey && !ev.ctrlKey && !ev.metaKey && (ev.key === "t" || ev.key === "T")) {
        ev.preventDefault();
        if (st.overlay && st.overlay.classList.contains("bs-tpl-open")) closeModal();
        else openModal();
      } else if (ev.key === "Escape" && st.overlay && st.overlay.classList.contains("bs-tpl-open")) {
        closeModal();
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { setTimeout(function () { mount(0); }, 100); });
  } else {
    setTimeout(function () { mount(0); }, 100);
  }
  window.addEventListener("load", function () { setTimeout(function () { mount(0); }, 250); });
})();
/* BS-STUDIO-LABEL-SYNC-V2 */
;(function () {
  "use strict";
  var SKIP = { SCRIPT:1, STYLE:1, TEXTAREA:1, CODE:1, PRE:1, NOSCRIPT:1, INPUT:1 };
  var running = false;
  function replaceExact() {
    if (running || !document.body || !document.createTreeWalker) return;
    running = true;
    try {
      var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false);
      var node;
      while ((node = w.nextNode())) {
        var p = node.parentElement;
        if (!p || SKIP[p.tagName]) continue;
        if (p.closest && p.closest("#codeInput, #bs-tpl-modal, .editor-wrap, #bs-ws-output-panel")) continue;
        var v = node.nodeValue || "";
        if (/^\s*compiler\s*$/i.test(v)) {
          node.nodeValue = v.replace(/compiler/i, "STUDIO");
        } else if (/\bcompiler\s+workbench\b/i.test(v)) {
          node.nodeValue = v.replace(/\bcompiler(\s+workbench)\b/i, "STUDIO$1");
        }
      }
      var navEls = document.querySelectorAll("a[href*='compiler.html'], nav a, header a, nav button, header button");
      for (var i = 0; i < navEls.length; i++) {
        var el = navEls[i];
        if ((el.textContent || "").trim().toLowerCase() === "compiler") {
          var lw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null, false);
          var tn;
          while ((tn = lw.nextNode())) {
            if (/compiler/i.test(tn.nodeValue || "")) {
              tn.nodeValue = tn.nodeValue.replace(/compiler/i, "STUDIO");
            }
          }
        }
      }
    } finally {
      running = false;
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", replaceExact);
  else replaceExact();
  window.addEventListener("load", replaceExact);
  setTimeout(replaceExact, 250);
  setTimeout(replaceExact, 900);
  setTimeout(replaceExact, 2200);
  if (window.MutationObserver && document.documentElement) {
    var obs = new MutationObserver(replaceExact);
    obs.observe(document.documentElement, { childList: true, subtree: true, characterData: true });
    setTimeout(function () { obs.disconnect(); }, 6000);
  }
})();