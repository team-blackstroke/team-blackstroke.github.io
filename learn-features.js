(function () {
  "use strict";

  var KEYS = {
    done: "bs_fx_done",
    saved: "bs_fx_saved",
    notes: "bs_fx_notes",
    paperTheme: "bs_fx_paper_theme",
    zoom: "bs_fx_zoom",
    last: "bs_fx_last",
    streak: "bs_fx_streak",
    quiz: "bs_fx_quiz",
    cards: "bs_fx_cards_done"
  };

  var QUIZZES = {
    dsa: [
      {
        q: "What is the main difference between a Data Structure and an Algorithm?",
        opts: [
          "Data Structures only work in C++, Algorithms only work in Python",
          "A Data Structure organizes data; an Algorithm is the step-by-step recipe operating on it",
          "Algorithms store bytes on disk; Data Structures draw UI screens",
          "They mean the exact same thing"
        ],
        ans: 1,
        why: "Just like a labeled wardrobe (data structure) lets a search routine (algorithm) check the Shirts shelf first."
      },
      {
        q: "Why is grabbing an item at index 4 in an Array super fast (O(1))?",
        opts: [
          "Arrays sort themselves automatically after every edit",
          "Elements sit side by side in memory, so the computer jumps straight to the address",
          "Arrays only store numbers smaller than 10",
          "Arrays search from both ends at once"
        ],
        ans: 1,
        why: "Contiguous memory lets the CPU compute start + (index * item_size) in a single step."
      },
      {
        q: "How do you reach the 5th item in a standard Linked List?",
        opts: [
          "Jump straight to index 4",
          "Start at the Head node and follow Next pointers one by one",
          "Binary search from the middle",
          "Look it up in a hash bucket"
        ],
        ans: 1,
        why: "Nodes can live anywhere in memory, so each node only knows the address of the next one."
      },
      {
        q: "Which rule does a Stack follow?",
        opts: [
          "FIFO — First In, First Out",
          "LIFO — Last In, First Out",
          "Random access by index",
          "Smallest number always leaves first"
        ],
        ans: 1,
        why: "Like a pile of plates: the last plate you push on top is the first one you pop off."
      },
      {
        q: "Which real-world scenario best models a Queue?",
        opts: [
          "Browser Back button history",
          "Undo (Ctrl+Z) inside a text editor",
          "A ticket counter line where the first person served leaves first",
          "Matching nested parentheses in code"
        ],
        ans: 2,
        why: "Queues are FIFO (First In, First Out): enqueue at the back, dequeue from the front."
      },
      {
        q: "What makes a Hash Table great for lookups?",
        opts: [
          "A hash function turns a key directly into an approximate bucket/slot for near-O(1) access",
          "It stores every key in strict alphabetical order",
          "It keeps keys inside a balanced binary tree",
          "It compresses keys into a single string"
        ],
        ans: 0,
        why: "Instead of scanning every entry, the hash function jumps directly to where the key belongs."
      },
      {
        q: "In a Binary Search Tree (BST), where do values smaller than a node go?",
        opts: [
          "Always at the root",
          "In the right subtree",
          "In the left subtree",
          "Into a separate linked list"
        ],
        ans: 2,
        why: "Every node keeps smaller values on its left branch and larger values on its right branch."
      },
      {
        q: "In a Min-Heap, which value is always sitting at the very top (root)?",
        opts: [
          "The most recently inserted value",
          "The smallest value",
          "The median value",
          "The largest value"
        ],
        ans: 1,
        why: "Heaps are perfect for priority queues because finding the highest-priority (min or max) item takes O(1)."
      },
      {
        q: "Which data structure shines for word autocomplete across a dictionary?",
        opts: [
          "Stack",
          "Trie (prefix tree)",
          "Circular Queue",
          "Min-Heap"
        ],
        ans: 1,
        why: "Tries share common starting letters (prefixes), making prefix lookups depend on word length rather than dictionary size."
      },
      {
        q: "Which Big-O time complexity grows slowest (stays fastest) as input n gets huge?",
        opts: [
          "O(n^2)",
          "O(n log n)",
          "O(log n)",
          "O(n)"
        ],
        ans: 2,
        why: "O(log n) cuts the problem in half every step (like binary search) — even 1,000,000 items take only ~20 steps."
      }
    ],
    linux: [
      {
        q: "Where does the entire Linux filesystem tree begin?",
        opts: [
          "C:\\",
          "/home",
          "/ (root directory)",
          "/bin"
        ],
        ans: 2,
        why: "Unlike Windows drive letters, Linux mounts everything under one single tree starting at /."
      },
      {
        q: "Which command shows hidden files (names starting with a dot) with full details?",
        opts: [
          "pwd -a",
          "ls -la",
          "cd ..",
          "cat -h"
        ],
        ans: 1,
        why: "-l prints long details (permissions, owner, size) and -a reveals dotfiles starting with a dot."
      },
      {
        q: "You see a suspicious file named photo.jpg in a CTF. How do you check its real file type?",
        opts: [
          "touch photo.jpg",
          "rm photo.jpg",
          "file photo.jpg",
          "mkdir photo.jpg"
        ],
        ans: 2,
        why: "file reads magic bytes inside the file header instead of trusting the file extension."
      },
      {
        q: "What does adding 2>/dev/null to a find command do?",
        opts: [
          "Saves matching files into /dev/null",
          "Hides noisy error messages like 'Permission denied'",
          "Runs find with root privileges",
          "Searches only inside /dev"
        ],
        ans: 1,
        why: "Stream 2 is stderr (errors). Redirecting it to /dev/null discards errors so only clean results show."
      },
      {
        q: "What is the difference between > and >> when redirecting output to a file?",
        opts: [
          "> appends; >> overwrites",
          "> overwrites the file; >> appends to the bottom",
          "Both delete the file after reading",
          ">> only redirects errors"
        ],
        ans: 1,
        why: "Be careful with a single > because it wipes existing content in the target file immediately."
      },
      {
        q: "What permissions does chmod 600 id_rsa give?",
        opts: [
          "Everyone can read, write, and execute",
          "Owner can read and write; Group and Others have zero access",
          "Owner can execute only; Group can read",
          "Group can write; Owner can only read"
        ],
        ans: 1,
        why: "6 = 4 (read) + 2 (write) for owner, and 0 / 0 locks out Group and Others — required by SSH."
      },
      {
        q: "You got trapped inside Vim. Which key sequence exits immediately WITHOUT saving?",
        opts: [
          "Ctrl + S",
          "Esc, then :q! and Enter",
          "Ctrl + C twice",
          "Type exit() and Enter"
        ],
        ans: 1,
        why: "Esc returns to Normal mode; :q! forces quit while discarding unsaved edits."
      },
      {
        q: "A frozen program ignores normal kill <PID>. Which command forces it to stop immediately?",
        opts: [
          "kill -9 <PID>",
          "jobs -f <PID>",
          "systemctl hide <PID>",
          "top -d <PID>"
        ],
        ans: 0,
        why: "Signal 9 (SIGKILL) tells the kernel to terminate the process right away without waiting for cleanup."
      },
      {
        q: "Which command lists open listening ports along with the processes using them?",
        opts: [
          "ping -c 4",
          "ss -tulpn",
          "scp -p",
          "wget --ports"
        ],
        ans: 1,
        why: "ss -tulpn shows TCP (-t), UDP (-u), Listening (-l), numeric ports (-n), and process names (-p)."
      },
      {
        q: "When you forget a Linux command flag offline, what is the fastest built-in way to check?",
        opts: [
          "rm --help",
          "man <command> or <command> --help",
          "cat /etc/passwd",
          "echo --flags"
        ],
        ans: 1,
        why: "man opens the full manual (search inside with /keyword, quit with q); --help gives a quick summary."
      }
    ]
  };

  var GLOSSARY = [
    { cat: "DSA", term: "Algorithm", def: "A clear, finite step-by-step procedure for solving a problem or transforming data." },
    { cat: "DSA", term: "Array", def: "A contiguous row of indexed boxes storing items side by side in memory (O(1) index lookup)." },
    { cat: "DSA", term: "Big-O Notation", def: "Measures how runtime or memory grows as input size (n) gets very large — ignoring tiny constants." },
    { cat: "DSA", term: "Binary Search", def: "Cuts a sorted list in half each step to locate a target in O(log n) time." },
    { cat: "DSA", term: "BST", def: "Binary Search Tree: left children hold smaller values, right children hold larger values." },
    { cat: "DSA", term: "Graph", def: "A collection of nodes (vertices) connected by links (edges) — models maps, networks, and friends." },
    { cat: "DSA", term: "Hash Table", def: "Uses a hash function to turn keys into bucket slots for near-instant lookups, inserts, and deletes." },
    { cat: "DSA", term: "Heap", def: "A tree-based priority structure keeping the smallest (Min-Heap) or largest (Max-Heap) item at the top." },
    { cat: "DSA", term: "Linked List", def: "A chain of nodes where each node stores a value plus a pointer to the next node in memory." },
    { cat: "DSA", term: "O(1) Constant", def: "Same speed whether you have 10 items or 10 million items (e.g., array index lookup)." },
    { cat: "DSA", term: "Queue (FIFO)", def: "First In, First Out collection — items join at the rear and leave from the front." },
    { cat: "DSA", term: "Stack (LIFO)", def: "Last In, First Out collection — you push and pop exclusively from the top." },
    { cat: "DSA", term: "Trie", def: "A prefix tree storing words character by character for super-fast autocomplete and word lookup." },
    { cat: "Linux", term: "Absolute Path", def: "Full address starting from root (/), e.g., /etc/hosts. Works regardless of your current folder." },
    { cat: "Linux", term: "chmod", def: "Changes read (4), write (2), and execute (1) permissions for Owner, Group, and Others." },
    { cat: "Linux", term: "Cron Job", def: "A scheduled command or script that Linux runs automatically at set times (check with crontab -l)." },
    { cat: "Linux", term: "Daemon / Service", def: "A background program (like ssh or nginx) managed via systemctl rather than an open window." },
    { cat: "Linux", term: "Distro", def: "A complete OS built around the Linux kernel plus tools and apps (Ubuntu, Kali, Parrot, Arch)." },
    { cat: "Linux", term: "Kernel", def: "The core engine connecting hardware (CPU, RAM, disk) to user applications." },
    { cat: "Linux", term: "PID", def: "Process ID — the unique number Linux stamps onto every running program." },
    { cat: "Linux", term: "Pipe (|)", def: "Feeds the stdout of the command on the left directly into the stdin of the command on the right." },
    { cat: "Linux", term: "Port", def: "A numbered software door on an IP address (22 = SSH, 80 = HTTP, 443 = HTTPS)." },
    { cat: "Linux", term: "Relative Path", def: "A path measured from your current folder (e.g., ./notes.txt or ../config)." },
    { cat: "Linux", term: "Root (/) & root", def: "/ is the top directory; root is the superuser account with full system control." },
    { cat: "Linux", term: "stderr (2)", def: "The error output stream — redirect with 2>/dev/null to silence permission-denied noise." },
    { cat: "Linux", term: "SUID Bit", def: "Special execute flag (shown as 's') letting a binary run with its owner's privileges (often root)." }
  ];

  // Safe storage helpers
  function loadJSON(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }
  function saveJSON(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (e) {}
  }

  function todayStr() {
    var d = new Date();
    var m = String(d.getMonth() + 1).padStart(2, "0");
    var day = String(d.getDate()).padStart(2, "0");
    return d.getFullYear() + "-" + m + "-" + day;
  }

  function bumpStreak() {
    var s = loadJSON(KEYS.streak, { count: 0, lastDate: "" });
    var today = todayStr();
    if (s.lastDate === today) return s.count;
    if (s.lastDate) {
      var prev = new Date(s.lastDate + "T00:00:00");
      var cur = new Date(today + "T00:00:00");
      var diff = Math.round((cur - prev) / 86400000);
      s.count = diff === 1 ? (s.count || 0) + 1 : 1;
    } else {
      s.count = 1;
    }
    s.lastDate = today;
    saveJSON(KEYS.streak, s);
    return s.count;
  }

  function getStreakCount() {
    var s = loadJSON(KEYS.streak, { count: 0, lastDate: "" });
    if (!s.lastDate) return 0;
    var prev = new Date(s.lastDate + "T00:00:00");
    var cur = new Date(todayStr() + "T00:00:00");
    var diff = Math.round((cur - prev) / 86400000);
    return diff <= 1 ? (s.count || 0) : 0;
  }

  function copyText(text, onDone) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        if (onDone) onDone();
      }).catch(function () {
        fallbackCopy(text, onDone);
      });
    } else {
      fallbackCopy(text, onDone);
    }
  }

  function fallbackCopy(text, onDone) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      if (onDone) onDone();
    } catch (e) {}
  }

  var toastTimer = null;
  function showToast(msg) {
    var el = document.getElementById("bs-fx-toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "bs-fx-toast";
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add("is-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove("is-show");
    }, 2200);
  }

  function playBeep() {
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      var ctx = new Ctx();
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = 660;
      gain.gain.value = 0.08;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      setTimeout(function () {
        osc.stop();
        if (ctx.close) ctx.close();
      }, 280);
    } catch (e) {}
  }

  function findLeafByRegex(regex, root) {
    var scope = root || document.body;
    var all = scope.querySelectorAll("button, a, div, span, h1, h2, h3, h4, p");
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      if (el.children.length === 0 && regex.test((el.textContent || "").trim())) {
        return el;
      }
    }
    for (var j = 0; j < all.length; j++) {
      if (regex.test((all[j].textContent || "").trim())) {
        return all[j];
      }
    }
    return null;
  }

  function injectCSS() {
    if (document.getElementById("bs-fx-style")) return;
    var st = document.createElement("style");
    st.id = "bs-fx-style";
    st.textContent = [
      /* 1. Top reading scroll progress bar */
      "#bs-fx-scroll-bar { position: fixed; top: 0; left: 0; height: 3px; width: 0%; z-index: 99999; background: var(--nav-accent-bright, var(--gold-bright, #f5c542)); box-shadow: 0 0 8px var(--nav-accent, var(--gold, #d4a017)); transition: width 0.08s linear; pointer-events: none; }",

      /* Toast */
      "#bs-fx-toast { position: fixed; bottom: 22px; left: 50%; transform: translateX(-50%) translateY(16px); background: #141417; color: #f4f4f5; border: 1px solid var(--nav-accent, var(--gold, #d4a017)); padding: 9px 18px; border-radius: 999px; font-family: Inter, Arial, sans-serif; font-size: 0.82rem; font-weight: 600; box-shadow: 0 12px 30px rgba(0,0,0,0.65); z-index: 100001; opacity: 0; pointer-events: none; transition: all 0.2s ease; }",
      "#bs-fx-toast.is-show { opacity: 1; transform: translateX(-50%) translateY(0); }",

      /* Sidebar controls */
      "#bs-fx-sidebar-box { margin: 8px 0 10px; padding: 10px; border-radius: 10px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.1); font-family: Inter, Arial, sans-serif; box-sizing: border-box; }",
      ".bs-fx-prog-top { display: flex; justify-content: space-between; align-items: center; font-size: 0.72rem; color: #d4d4d8; margin-bottom: 6px; font-weight: 600; }",
      ".bs-fx-streak { color: var(--nav-accent-bright, var(--gold-bright, #f5c542)); }",
      ".bs-fx-prog-track { width: 100%; height: 5px; border-radius: 999px; background: rgba(255,255,255,0.08); overflow: hidden; margin-bottom: 9px; }",
      ".bs-fx-prog-fill { height: 100%; width: 0%; background: var(--nav-accent-bright, var(--gold-bright, #f5c542)); border-radius: 999px; transition: width 0.22s ease; }",
      ".bs-fx-search-wrap { position: relative; margin-bottom: 8px; }",
      "#bs-fx-search { width: 100%; box-sizing: border-box; padding: 6px 26px 6px 10px; border-radius: 7px; border: 1px solid rgba(255,255,255,0.14); background: #0f0f12; color: #f4f4f5; font-size: 0.78rem; outline: none; }",
      "#bs-fx-search:focus { border-color: var(--nav-accent, var(--gold, #d4a017)); }",
      "#bs-fx-search-clr { position: absolute; right: 6px; top: 50%; transform: translateY(-50%); background: transparent; border: none; color: #a1a1aa; cursor: pointer; font-size: 0.9rem; line-height: 1; display: none; padding: 2px; }",
      ".bs-fx-filters { display: flex; gap: 5px; }",
      ".bs-fx-flt { flex: 1; padding: 4px 6px; border-radius: 6px; border: 1px solid rgba(255,255,255,0.12); background: transparent; color: #a1a1aa; font-size: 0.7rem; font-weight: 600; cursor: pointer; transition: all 0.14s ease; }",
      ".bs-fx-flt:hover { color: #f4f4f5; border-color: rgba(255,255,255,0.28); }",
      ".bs-fx-flt.is-on { color: var(--nav-accent-bright, var(--gold-bright, #f5c542)); border-color: var(--nav-accent, var(--gold, #d4a017)); background: rgba(255,255,255,0.06); }",
      "#bs-fx-empty-msg { display: none; font-size: 0.76rem; color: #a1a1aa; text-align: center; padding: 12px 6px; font-family: Inter, Arial, sans-serif; }",

      /* Non-destructive chapter completion & bookmark badges via ::after */
      "[data-bs-fx-saved='1']::before { content: '\\2605'; color: #f5c542; font-size: 0.72rem; margin-right: 4px; flex-shrink: 0; }",
      "[data-bs-fx-done='1']::after { content: '\\2713'; color: #4ade80; font-size: 0.78rem; font-weight: 800; margin-left: 5px; flex-shrink: 0; }",

      /* Column-safe scroll well */
      ".bs-fx-well-col { display: flex !important; flex-direction: column !important; flex-wrap: nowrap !important; align-items: center !important; justify-content: flex-start !important; align-content: flex-start !important; padding-bottom: 48px !important; overflow-y: auto !important; overflow-x: hidden !important; }",
      "html body .bs-fx-paper-flow { height: auto !important; min-height: fit-content !important; max-height: none !important; flex: 0 0 auto !important; flex-shrink: 0 !important; align-self: center !important; margin: 0 auto 20px !important; overflow: visible !important; position: relative !important; z-index: 1 !important; box-sizing: border-box !important; }",

      /* Reader utility toolbar above paper */
      "#bs-fx-toolbar { width: 100%; max-width: 740px; margin: 0 auto 14px; padding: 9px 12px; border-radius: 9px; background: #141418; border: 1px solid rgba(255,255,255,0.12); box-sizing: border-box; font-family: Inter, Arial, sans-serif; display: flex; flex-direction: column; gap: 7px; flex: 0 0 auto !important; flex-shrink: 0 !important; position: relative !important; z-index: 2 !important; }",
      ".bs-fx-row { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }",
      ".bs-fx-row-split { justify-content: space-between; }",
      ".bs-fx-group { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; }",
      ".bs-fx-meta-pill { font-size: 0.72rem; color: #d4d4d8; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); padding: 4px 8px; border-radius: 6px; white-space: nowrap; }",
      ".bs-fx-btn { padding: 4px 9px; border-radius: 6px; border: 1px solid rgba(255,255,255,0.15); background: #1d1d22; color: #e4e4e7; font-family: Inter, Arial, sans-serif; font-size: 0.73rem; font-weight: 600; cursor: pointer; transition: all 0.14s ease; white-space: nowrap; line-height: 1.3; }",
      ".bs-fx-btn:hover { background: #27272e; border-color: rgba(255,255,255,0.3); color: #fff; }",
      ".bs-fx-btn.is-on { border-color: var(--nav-accent, var(--gold, #d4a017)); color: var(--nav-accent-bright, var(--gold-bright, #f5c542)); background: rgba(255,255,255,0.08); }",
      ".bs-fx-btn.is-done { border-color: #22c55e; color: #4ade80; background: rgba(34,197,94,0.12); }",
      ".bs-fx-btn.is-saved { border-color: #f59e0b; color: #fbbf24; background: rgba(245,158,11,0.12); }",
      ".bs-fx-btn-resume { border-color: var(--nav-accent, var(--gold, #d4a017)); color: var(--nav-accent-bright, var(--gold-bright, #f5c542)); background: rgba(255,255,255,0.06); }",
      ".bs-fx-zoom-lbl { font-size: 0.72rem; color: #a1a1aa; min-width: 34px; text-align: center; font-variant-numeric: tabular-nums; }",
      "#bs-fx-pomo-btn { font-variant-numeric: tabular-nums; }",

      /* Paper Font Zoom & Paper Themes (Light / Sepia / Dark) */
      "html body .bs-fx-zoomed { font-size: var(--bs-fx-font-scale, 100%) !important; }",
      "html body .bs-fx-zoomed p, html body .bs-fx-zoomed li { font-size: 0.98em !important; }",
      "html body .bs-fx-paper-sepia { background: #f4ebd4 !important; color: #2b2114 !important; box-shadow: 0 18px 50px rgba(0,0,0,0.5) !important; }",
      "html body .bs-fx-paper-sepia h1, html body .bs-fx-paper-sepia h2, html body .bs-fx-paper-sepia strong { color: #1c150c !important; }",
      "html body .bs-fx-paper-sepia h3 { color: #7c2d12 !important; }",
      "html body .bs-fx-paper-sepia code { background: #e8dcc0 !important; color: #2b2114 !important; }",
      "html body .bs-fx-paper-sepia .bs-lh-example { background: #ebe0c4 !important; color: #2b2114 !important; }",
      "html body .bs-fx-paper-sepia .bs-lh-tip { background: #f8e8be !important; border-color: #d6b66f !important; color: #5c3c09 !important; }",
      "html body .bs-fx-paper-sepia .bs-lh-table th { background: #e7dab8 !important; color: #1c150c !important; }",
      "html body .bs-fx-paper-sepia .bs-lh-table th, html body .bs-fx-paper-sepia .bs-lh-table td { border-color: #cfbe96 !important; color: #2b2114 !important; }",

      "html body .bs-fx-paper-dark { background: #141418 !important; color: #e4e4e7 !important; border: 1px solid rgba(255,255,255,0.12) !important; box-shadow: 0 18px 50px rgba(0,0,0,0.75) !important; }",
      "html body .bs-fx-paper-dark h1, html body .bs-fx-paper-dark h2, html body .bs-fx-paper-dark strong, html body .bs-fx-paper-dark p, html body .bs-fx-paper-dark li { color: #e4e4e7 !important; }",
      "html body .bs-fx-paper-dark h3 { color: var(--nav-accent-bright, var(--gold-bright, #f5c542)) !important; }",
      "html body .bs-fx-paper-dark .bs-lh-meta { color: #a1a1aa !important; border-bottom-color: rgba(255,255,255,0.12) !important; }",
      "html body .bs-fx-paper-dark code { background: #27272e !important; color: #f8fafc !important; }",
      "html body .bs-fx-paper-dark .bs-lh-example { background: #1e1e24 !important; color: #e4e4e7 !important; }",
      "html body .bs-fx-paper-dark .bs-lh-tip { background: #261f12 !important; border-color: #78350f !important; color: #fde68a !important; }",
      "html body .bs-fx-paper-dark .bs-lh-table th { background: #1f1f26 !important; color: #f4f4f5 !important; }",
      "html body .bs-fx-paper-dark .bs-lh-table th, html body .bs-fx-paper-dark .bs-lh-table td { border-color: #2e2e36 !important; color: #e4e4e7 !important; }",
      "html body .bs-fx-paper-dark .bs-lh-pager { border-top-color: rgba(255,255,255,0.12) !important; }",
      "html body .bs-fx-paper-dark .bs-lh-pager button { background: #22222a !important; color: #f4f4f5 !important; border-color: rgba(255,255,255,0.16) !important; }",

      /* Copy button on code/terminal blocks */
      ".bs-fx-code-rel { position: relative !important; padding-right: 76px !important; }",
      ".bs-fx-copy-btn { position: absolute; top: 8px; right: 8px; padding: 3px 8px; font-family: Inter, Arial, sans-serif; font-size: 0.68rem; font-weight: 600; border-radius: 5px; border: 1px solid rgba(255,255,255,0.22); background: #23232a; color: #e4e4e7; cursor: pointer; z-index: 2; transition: all 0.14s ease; }",
      ".bs-fx-copy-btn:hover { border-color: var(--nav-accent-bright, var(--gold-bright, #f5c542)); color: #fff; }",
      ".bs-fx-copy-btn.is-copied { background: #14532d; border-color: #22c55e; color: #86efac; }",

      /* Quick Check Quiz & Personal Notes cards below paper */
      "#bs-fx-extras { width: 100%; max-width: 740px; margin: 16px auto 0; display: flex; flex-direction: column; gap: 12px; font-family: Inter, Arial, sans-serif; box-sizing: border-box; flex: 0 0 auto !important; flex-shrink: 0 !important; position: relative !important; z-index: 2 !important; }",
      ".bs-fx-card { background: #141418; border: 1px solid rgba(255,255,255,0.12); border-radius: 9px; padding: 16px 18px; color: #e4e4e7; box-sizing: border-box; }",
      ".bs-fx-card-hdr { display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-bottom: 10px; }",
      ".bs-fx-card-title { font-size: 0.85rem; font-weight: 700; color: var(--nav-accent-bright, var(--gold-bright, #f5c542)); letter-spacing: 0.02em; text-transform: uppercase; }",
      ".bs-fx-q-text { font-size: 0.92rem; line-height: 1.5; margin: 0 0 11px; color: #f4f4f5; }",
      ".bs-fx-q-opts { display: flex; flex-direction: column; gap: 7px; }",
      ".bs-fx-q-opt { text-align: left; padding: 9px 12px; border-radius: 7px; border: 1px solid rgba(255,255,255,0.14); background: #1c1c22; color: #e4e4e7; font-family: Inter, Arial, sans-serif; font-size: 0.83rem; cursor: pointer; transition: all 0.14s ease; }",
      ".bs-fx-q-opt:hover { border-color: var(--nav-accent, var(--gold, #d4a017)); background: #24242c; }",
      ".bs-fx-q-opt.is-right { border-color: #22c55e !important; background: rgba(34,197,94,0.16) !important; color: #bbf7d0 !important; }",
      ".bs-fx-q-opt.is-wrong { border-color: #ef4444 !important; background: rgba(239,68,68,0.16) !important; color: #fecaca !important; }",
      ".bs-fx-q-why { margin-top: 10px; padding: 9px 12px; border-radius: 6px; background: rgba(255,255,255,0.04); border-left: 3px solid var(--nav-accent, var(--gold, #d4a017)); font-size: 0.81rem; color: #d4d4d8; line-height: 1.45; display: none; }",
      "#bs-fx-note-area { width: 100%; min-height: 92px; box-sizing: border-box; resize: vertical; padding: 10px 12px; border-radius: 7px; border: 1px solid rgba(255,255,255,0.14); background: #0d0d10; color: #f4f4f5; font-family: Inter, Arial, sans-serif; font-size: 0.84rem; line-height: 1.5; outline: none; }",
      "#bs-fx-note-area:focus { border-color: var(--nav-accent, var(--gold, #d4a017)); }",
      ".bs-fx-note-foot { display: flex; justify-content: space-between; align-items: center; margin-top: 7px; font-size: 0.72rem; color: #a1a1aa; }",

      /* Focus / Zen Mode */
      "body.bs-fx-focus .bs-fx-hide-focus { display: none !important; }",
      "body.bs-fx-focus .bs-fx-expand-focus { grid-column: 1 / -1 !important; width: 100% !important; max-width: 100% !important; }",
      "#bs-fx-focus-exit { position: fixed; right: 22px; bottom: 22px; z-index: 99998; display: none; padding: 9px 16px; border-radius: 999px; border: 1px solid var(--nav-accent, var(--gold, #d4a017)); background: #141418; color: var(--nav-accent-bright, var(--gold-bright, #f5c542)); font-family: Inter, Arial, sans-serif; font-size: 0.8rem; font-weight: 700; cursor: pointer; box-shadow: 0 10px 26px rgba(0,0,0,0.7); }",
      "body.bs-fx-focus #bs-fx-focus-exit { display: block; }",

      /* Modal (Glossary / Flashcards / Shortcuts) */
      "#bs-fx-modal-bg { position: fixed; inset: 0; background: rgba(0,0,0,0.78); z-index: 100000; display: none; align-items: center; justify-content: center; padding: 18px; backdrop-filter: blur(4px); }",
      "#bs-fx-modal-bg.is-open { display: flex; }",
      ".bs-fx-modal { width: 100%; max-width: 680px; max-height: 86vh; background: #121216; border: 1px solid rgba(255,255,255,0.16); border-radius: 12px; display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 24px 70px rgba(0,0,0,0.85); font-family: Inter, Arial, sans-serif; color: #e4e4e7; }",
      ".bs-fx-modal-hdr { display: flex; justify-content: space-between; align-items: center; padding: 14px 18px; border-bottom: 1px solid rgba(255,255,255,0.1); }",
      ".bs-fx-modal-hdr h3 { margin: 0; font-size: 1rem; color: var(--nav-accent-bright, var(--gold-bright, #f5c542)); }",
      ".bs-fx-modal-body { padding: 16px 18px; overflow-y: auto; overflow-x: hidden; flex: 1; }",
      ".bs-fx-g-item { padding: 10px 12px; border: 1px solid rgba(255,255,255,0.09); border-radius: 8px; background: #19191f; margin-bottom: 8px; }",
      ".bs-fx-g-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px; }",
      ".bs-fx-g-term { font-weight: 700; color: #f4f4f5; font-size: 0.88rem; }",
      ".bs-fx-g-cat { font-size: 0.66rem; font-weight: 700; padding: 2px 7px; border-radius: 999px; border: 1px solid rgba(255,255,255,0.18); color: var(--nav-accent-bright, var(--gold-bright, #f5c542)); }",
      ".bs-fx-g-def { font-size: 0.82rem; color: #c4c4cc; line-height: 1.45; }",
      ".bs-fx-fc-scene { perspective: 1200px; margin: 12px 0; padding: 8px 4px; }",
      ".bs-fx-fc-slider { transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s ease; will-change: transform, opacity; }",
      ".bs-fx-fc-slider.is-out-left { transform: translateX(-36px) scale(0.97); opacity: 0; }",
      ".bs-fx-fc-slider.is-out-right { transform: translateX(36px) scale(0.97); opacity: 0; }",
      ".bs-fx-fc-slider.is-prep-left { transform: translateX(-36px) scale(0.97); opacity: 0; transition: none !important; }",
      ".bs-fx-fc-slider.is-prep-right { transform: translateX(36px) scale(0.97); opacity: 0; transition: none !important; }",
      ".bs-fx-fc-stage { display: grid; grid-template-areas: face; min-height: 215px; cursor: pointer; user-select: none; transform-style: preserve-3d; -webkit-transform-style: preserve-3d; transition: transform 0.54s cubic-bezier(0.22, 1, 0.36, 1); }",
      ".bs-fx-fc-stage.is-flipped { transform: rotateY(180deg); }",
      ".bs-fx-fc-face { grid-area: face; box-sizing: border-box; border: 1px solid var(--nav-accent, var(--gold, #d4a017)); border-radius: 12px; background: linear-gradient(160deg, #1b1b22, #111115); display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 28px 30px; backface-visibility: hidden; -webkit-backface-visibility: hidden; box-shadow: 0 12px 28px rgba(0,0,0,0.38); transition: border-color 0.22s ease, box-shadow 0.22s ease; }",
      ".bs-fx-fc-scene:hover .bs-fx-fc-face { box-shadow: 0 16px 36px rgba(0,0,0,0.52); }",
      ".bs-fx-fc-back { transform: rotateY(180deg); background: linear-gradient(160deg, #211b1e, #111116); }",
      ".bs-fx-fc-stage.is-mastered .bs-fx-fc-face { border-color: #22c55e; }",
      ".bs-fx-fc-label { font-size: 0.7rem; text-transform: uppercase; letter-spacing: 0.1em; color: var(--nav-accent-bright, var(--gold-bright, #f5c542)); margin-bottom: 10px; font-weight: 700; }",
      ".bs-fx-fc-main { font-size: 1.32rem; font-weight: 700; color: #f4f4f5; line-height: 1.45; }",
      ".bs-fx-fc-back .bs-fx-fc-main { font-size: 1.04rem; font-weight: 500; color: #e4e4e7; line-height: 1.56; }",
      ".bs-fx-fc-sub { font-size: 0.76rem; color: #a1a1aa; margin-top: 14px; }",
      ".bs-fx-sc-table { width: 100%; border-collapse: collapse; font-size: 0.82rem; }",
      ".bs-fx-sc-table td { padding: 7px 8px; border-bottom: 1px solid rgba(255,255,255,0.08); }",
      ".bs-fx-kbd { display: inline-block; padding: 2px 7px; border-radius: 4px; background: #22222a; border: 1px solid rgba(255,255,255,0.2); font-family: Consolas, monospace; font-size: 0.75rem; color: #f4f4f5; }"
    ].join("\n");
    document.head.appendChild(st);
  }

  function initWithRetry(tries) {
    var linuxListEl = document.getElementById("bs-linux-chapters");
    var linuxPaperEl = document.getElementById("bs-linux-paper");
    if ((!linuxListEl || !linuxPaperEl) && tries < 15) {
      setTimeout(function () { initWithRetry(tries + 1); }, 80);
      return;
    }
    if (!linuxListEl || !linuxPaperEl) return;
    boot(linuxListEl, linuxPaperEl);
  }

  function boot(linuxListEl, linuxPaperEl) {
    injectCSS();

    var dsaListParent = linuxListEl.previousElementSibling;
    var dsaPaperEl = linuxPaperEl.previousElementSibling;
    var scrollWell = linuxPaperEl.parentElement;
    var sidebarTitleEl = findLeafByRegex(/^(DSA|LINUX)\s+CHAPTERS\s*\(\d+\)$/i);
    var readerTitleEl = findLeafByRegex(/^Chapter\s+\d+\s+of\s+\d+/i);
    var dsaTabBtn = findLeafByRegex(/^DSA\s+Handbook$/i);
    var linuxTabBtn = findLeafByRegex(/^Linux\s+Handbook$/i);
    var printBtn = findLeafByRegex(/^Print\s*\/\s*Save\s*PDF$/i);
    var siteHeader = document.getElementById("siteHeader") || document.querySelector("header");
    var bannerHeading = findLeafByRegex(/BLACK\s+STROKE\s+LEARNING\s+HUB/i);

    if (scrollWell) {
      scrollWell.classList.add("bs-fx-well-col");
      Array.from(scrollWell.children).forEach(function (el) {
        if (el.id !== "bs-fx-toolbar" && el.id !== "bs-fx-extras") {
          el.classList.add("bs-fx-paper-flow");
        }
      });
      scrollWell.querySelectorAll("button").forEach(function (b) {
        if (/Previous/i.test(b.textContent || "") && b.id !== "bs-lh-prev") {
          [b, b.parentElement].forEach(function (node) {
            if (!node || node === scrollWell || node === dsaPaperEl || node === linuxPaperEl) return;
            var ns = getComputedStyle(node);
            if (ns.position === "absolute" || ns.position === "fixed" || ns.position === "sticky") {
              node.style.setProperty("position", "relative", "important");
              node.style.setProperty("top", "auto", "important");
              node.style.setProperty("bottom", "auto", "important");
              node.style.setProperty("left", "auto", "important");
              node.style.setProperty("right", "auto", "important");
            }
          });
        }
      });
    }
    if (dsaPaperEl) dsaPaperEl.classList.add("bs-fx-paper-flow");
    if (linuxPaperEl) linuxPaperEl.classList.add("bs-fx-paper-flow");

    // Locate sidebar card & reader card for Focus Mode
    var sidebarCard = sidebarTitleEl ? sidebarTitleEl.parentElement : null;
    while (sidebarCard && sidebarCard.parentElement && !sidebarCard.parentElement.contains(scrollWell)) {
      sidebarCard = sidebarCard.parentElement;
    }
    var readerCard = scrollWell;
    while (readerCard && readerCard.parentElement && sidebarCard && readerCard.parentElement !== sidebarCard.parentElement) {
      readerCard = readerCard.parentElement;
    }
    var bannerCard = bannerHeading ? bannerHeading.parentElement : null;
    while (bannerCard && bannerCard.parentElement && bannerCard.parentElement !== document.body && !bannerCard.contains(dsaTabBtn)) {
      bannerCard = bannerCard.parentElement;
    }
    if (siteHeader) siteHeader.classList.add("bs-fx-hide-focus");
    if (bannerCard && bannerCard !== document.body) bannerCard.classList.add("bs-fx-hide-focus");
    if (sidebarCard && sidebarCard !== document.body) sidebarCard.classList.add("bs-fx-hide-focus");
    if (readerCard && readerCard !== document.body) readerCard.classList.add("bs-fx-expand-focus");

    // 1. Scroll progress bar + Focus Exit pill
    var scrollBar = document.createElement("div");
    scrollBar.id = "bs-fx-scroll-bar";
    document.body.appendChild(scrollBar);

    var focusExit = document.createElement("button");
    focusExit.id = "bs-fx-focus-exit";
    focusExit.type = "button";
    focusExit.textContent = "Exit Focus (Esc)";
    focusExit.addEventListener("click", function () { toggleFocus(false); });
    document.body.appendChild(focusExit);

    // 2. Sidebar Box (Progress, Streak, Search, Filter)
    var sideBox = document.createElement("div");
    sideBox.id = "bs-fx-sidebar-box";
    sideBox.innerHTML =
      '<div class="bs-fx-prog-top"><span id="bs-fx-prog-lbl">0 / 10 done</span><span class="bs-fx-streak" id="bs-fx-streak-lbl">0d streak</span></div>' +
      '<div class="bs-fx-prog-track"><div class="bs-fx-prog-fill" id="bs-fx-prog-fill"></div></div>' +
      '<div class="bs-fx-search-wrap">' +
        '<input id="bs-fx-search" type="text" placeholder="Filter chapters (press /)" autocomplete="off" />' +
        '<button id="bs-fx-search-clr" type="button" title="Clear search">&times;</button>' +
      '</div>' +
      '<div class="bs-fx-filters">' +
        '<button type="button" class="bs-fx-flt is-on" data-flt="all">All</button>' +
        '<button type="button" class="bs-fx-flt" data-flt="saved">Saved</button>' +
        '<button type="button" class="bs-fx-flt" data-flt="todo">Todo</button>' +
      '</div>';

    var emptyMsg = document.createElement("div");
    emptyMsg.id = "bs-fx-empty-msg";
    emptyMsg.textContent = "No matching chapters.";

    if (dsaListParent && dsaListParent.parentElement) {
      dsaListParent.parentElement.insertBefore(sideBox, dsaListParent);
      linuxListEl.parentElement.insertBefore(emptyMsg, linuxListEl.nextSibling);
    }

    // 3. Reader Utility Toolbar (above paper card)
    var toolbar = document.createElement("div");
    toolbar.id = "bs-fx-toolbar";
    toolbar.innerHTML =
      '<div class="bs-fx-row bs-fx-row-split">' +
        '<div class="bs-fx-group">' +
          '<span class="bs-fx-meta-pill" id="bs-fx-readtime">~2 min</span>' +
          '<button type="button" class="bs-fx-btn" id="bs-fx-done-btn" title="Mark chapter complete (M)">Mark Done</button>' +
          '<button type="button" class="bs-fx-btn" id="bs-fx-save-btn" title="Bookmark chapter (B)">&#9734; Save</button>' +
          '<button type="button" class="bs-fx-btn" id="bs-fx-link-btn" title="Copy direct link to this chapter">Link</button>' +
          '<button type="button" class="bs-fx-btn" id="bs-fx-tts-btn" title="Read chapter aloud">Listen</button>' +
          '<button type="button" class="bs-fx-btn" id="bs-fx-focus-btn" title="Toggle focus mode (F)">Focus</button>' +
        '</div>' +
        '<div class="bs-fx-group">' +
          '<button type="button" class="bs-fx-btn bs-fx-btn-resume" id="bs-fx-resume-btn" style="display:none;"></button>' +
        '</div>' +
      '</div>' +
      '<div class="bs-fx-row bs-fx-row-split">' +
        '<div class="bs-fx-group">' +
          '<button type="button" class="bs-fx-btn" data-ptheme="light" title="Paper White">Light</button>' +
          '<button type="button" class="bs-fx-btn" data-ptheme="sepia" title="Warm Sepia">Sepia</button>' +
          '<button type="button" class="bs-fx-btn" data-ptheme="dark" title="Dark Paper">Dark</button>' +
          '<span style="width:4px;"></span>' +
          '<button type="button" class="bs-fx-btn" id="bs-fx-zm-out" title="Smaller text">A-</button>' +
          '<span class="bs-fx-zoom-lbl" id="bs-fx-zm-lbl">100%</span>' +
          '<button type="button" class="bs-fx-btn" id="bs-fx-zm-in" title="Larger text">A+</button>' +
        '</div>' +
        '<div class="bs-fx-group">' +
          '<button type="button" class="bs-fx-btn" id="bs-fx-glossary-btn" title="Searchable DSA & Linux glossary">Glossary</button>' +
          '<button type="button" class="bs-fx-btn" id="bs-fx-cards-btn" title="Interactive flashcard drill">Cards</button>' +
          '<button type="button" class="bs-fx-btn" id="bs-fx-pomo-btn" title="Click to start/pause timer; Right-click to toggle 25m/5m">25:00 &#9654;</button>' +
          '<button type="button" class="bs-fx-btn" id="bs-fx-help-btn" title="Keyboard shortcuts & data (?)">?</button>' +
        '</div>' +
      '</div>';

    if (scrollWell) {
      var firstPaper = dsaPaperEl || linuxPaperEl;
      scrollWell.insertBefore(toolbar, firstPaper);
    }

    // 4. Below-paper extras (Quick Check Quiz + Personal Study Notes)
    var extras = document.createElement("div");
    extras.id = "bs-fx-extras";
    extras.innerHTML =
      '<div class="bs-fx-card" id="bs-fx-quiz-card">' +
        '<div class="bs-fx-card-hdr">' +
          '<span class="bs-fx-card-title" id="bs-fx-quiz-title">Quick Check</span>' +
          '<button type="button" class="bs-fx-btn" id="bs-fx-quiz-reset">Retry</button>' +
        '</div>' +
        '<p class="bs-fx-q-text" id="bs-fx-q-text"></p>' +
        '<div class="bs-fx-q-opts" id="bs-fx-q-opts"></div>' +
        '<div class="bs-fx-q-why" id="bs-fx-q-why"></div>' +
      '</div>' +
      '<div class="bs-fx-card" id="bs-fx-notes-card">' +
        '<div class="bs-fx-card-hdr">' +
          '<span class="bs-fx-card-title" id="bs-fx-notes-title">Personal Study Notes</span>' +
          '<button type="button" class="bs-fx-btn" id="bs-fx-export-notes">Export All (.txt)</button>' +
        '</div>' +
        '<textarea id="bs-fx-note-area" placeholder="Write your own notes, examples, or CTF commands for this chapter (auto-saved locally)..."></textarea>' +
        '<div class="bs-fx-note-foot"><span id="bs-fx-note-status">Not saved yet</span><span id="bs-fx-note-count">0 chars</span></div>' +
      '</div>';

    if (scrollWell) {
      scrollWell.appendChild(extras);
    }

    // 5. Shared Modal overlay
    var modalBg = document.createElement("div");
    modalBg.id = "bs-fx-modal-bg";
    modalBg.innerHTML =
      '<div class="bs-fx-modal" role="dialog" aria-modal="true">' +
        '<div class="bs-fx-modal-hdr"><h3 id="bs-fx-modal-title"></h3><button type="button" class="bs-fx-btn" id="bs-fx-modal-close">&times; Close</button></div>' +
        '<div class="bs-fx-modal-body" id="bs-fx-modal-body"></div>' +
      '</div>';
    document.body.appendChild(modalBg);

    function closeModal() {
      modalBg.classList.remove("is-open");
      activeModal = null;
    }
    var activeModal = null;
    document.getElementById("bs-fx-modal-close").addEventListener("click", closeModal);
    modalBg.addEventListener("click", function (e) {
      if (e.target === modalBg) closeModal();
    });

    // State
    var state = {
      filter: "all",
      query: "",
      paperTheme: localStorage.getItem(KEYS.paperTheme) || "light",
      zoom: parseInt(localStorage.getItem(KEYS.zoom) || "100", 10) || 100,
      lastSig: "",
      pomoMode: "work",
      pomoSecs: 25 * 60,
      pomoRunning: false,
      pomoTimer: null,
      speaking: false,
      cardIdx: 0,
      cardOrder: GLOSSARY.map(function (_, i) { return i; }),
      cardFlipped: false
    };

    function getTrack() {
      if (linuxPaperEl && getComputedStyle(linuxPaperEl).display !== "none") return "linux";
      if (sidebarTitleEl && /LINUX/i.test(sidebarTitleEl.textContent || "")) return "linux";
      return "dsa";
    }

    function getChapterItems(track) {
      if (track === "linux") {
        return Array.from(linuxListEl.querySelectorAll("button.bs-lh-ch-item"));
      }
      if (!dsaListParent) return [];
      return Array.from(dsaListParent.children).filter(function (el) {
        return el.id !== "bs-linux-chapters" && el.tagName !== "SCRIPT";
      });
    }

    function getCurrentIndex(track) {
      if (readerTitleEl) {
        var m = (readerTitleEl.textContent || "").match(/Chapter\s+(\d+)\s+of\s+(\d+)/i);
        if (m) return Math.max(0, parseInt(m[1], 10) - 1);
      }
      var items = getChapterItems(track);
      for (var i = 0; i < items.length; i++) {
        if (/active|selected/i.test(items[i].className || "")) return i;
      }
      return 0;
    }

    function getActivePaper(track) {
      return track === "linux" ? linuxPaperEl : dsaPaperEl;
    }

    function stopTTS() {
      if (window.speechSynthesis) {
        try { window.speechSynthesis.cancel(); } catch (e) {}
      }
      state.speaking = false;
      var b = document.getElementById("bs-fx-tts-btn");
      if (b) {
        b.textContent = "Listen";
        b.classList.remove("is-on");
      }
    }

    function applyPaperThemeAndZoom() {
      var papers = [dsaPaperEl, linuxPaperEl].filter(Boolean);
      papers.forEach(function (p) {
        p.classList.remove("bs-fx-paper-sepia", "bs-fx-paper-dark");
        if (state.paperTheme === "sepia") p.classList.add("bs-fx-paper-sepia");
        else if (state.paperTheme === "dark") p.classList.add("bs-fx-paper-dark");
        p.classList.add("bs-fx-zoomed");
        p.style.setProperty("--bs-fx-font-scale", state.zoom + "%");
      });
      toolbar.querySelectorAll("[data-ptheme]").forEach(function (btn) {
        btn.classList.toggle("is-on", btn.getAttribute("data-ptheme") === state.paperTheme);
      });
      document.getElementById("bs-fx-zm-lbl").textContent = state.zoom + "%";
    }

    function addCopyButtons(paper) {
      if (!paper) return;
      var blocks = paper.querySelectorAll(".bs-lh-term, pre");
      blocks.forEach(function (blk) {
        if (blk.querySelector(".bs-fx-copy-btn")) return;
        blk.classList.add("bs-fx-code-rel");
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "bs-fx-copy-btn";
        btn.textContent = "Copy";
        btn.title = "Copy commands (Shift+Click copies raw output too)";
        btn.addEventListener("click", function (e) {
          e.stopPropagation();
          var clone = blk.cloneNode(true);
          var cb = clone.querySelector(".bs-fx-copy-btn");
          if (cb) cb.remove();
          var raw = (clone.textContent || "").trim();
          var out = raw;
          if (!e.shiftKey && blk.classList.contains("bs-lh-term") && /(?:^|\n)\$\s+/.test(raw)) {
            var cmds = raw.split(/\r?\n/).filter(function (line) {
              return /^\$\s+/.test(line.trim());
            }).map(function (line) {
              return line.trim().replace(/^\$\s+/, "").replace(/\s+#.*$/, "").trim();
            });
            if (cmds.length) out = cmds.join("\n");
          }
          copyText(out, function () {
            btn.textContent = "Copied!";
            btn.classList.add("is-copied");
            setTimeout(function () {
              btn.textContent = "Copy";
              btn.classList.remove("is-copied");
            }, 1400);
          });
        });
        blk.appendChild(btn);
      });
    }

    function updateReadTime(paper) {
      var pill = document.getElementById("bs-fx-readtime");
      if (!paper || !pill) return;
      var clone = paper.cloneNode(true);
      clone.querySelectorAll(".bs-fx-copy-btn, .bs-lh-pager").forEach(function (el) { el.remove(); });
      var words = (clone.textContent || "").trim().split(/\s+/).filter(Boolean).length;
      var mins = Math.max(1, Math.round(words / 185));
      pill.textContent = "~" + mins + " min • " + words + " words";
    }

    function updateSidebarUI() {
      var track = getTrack();
      var doneMap = loadJSON(KEYS.done, {});
      var savedMap = loadJSON(KEYS.saved, {});
      var items = getChapterItems(track);
      var doneCount = 0;
      var visibleCount = 0;
      var q = state.query.toLowerCase().trim();

      items.forEach(function (el, idx) {
        var key = track + ":" + idx;
        var isDone = !!doneMap[key];
        var isSaved = !!savedMap[key];
        if (isDone) doneCount++;
        el.setAttribute("data-bs-fx-done", isDone ? "1" : "0");
        el.setAttribute("data-bs-fx-saved", isSaved ? "1" : "0");

        var text = (el.textContent || "").toLowerCase();
        var matchSearch = !q || text.indexOf(q) !== -1;
        var matchFlt = state.filter === "all" || (state.filter === "saved" && isSaved) || (state.filter === "todo" && !isDone);
        if (matchSearch && matchFlt) {
          el.style.display = "";
          visibleCount++;
        } else {
          el.style.display = "none";
        }
      });

      var total = items.length || 10;
      document.getElementById("bs-fx-prog-lbl").textContent = doneCount + " / " + total + " done";
      document.getElementById("bs-fx-prog-fill").style.width = Math.round((doneCount / total) * 100) + "%";
      document.getElementById("bs-fx-streak-lbl").textContent = getStreakCount() + "d streak";
      emptyMsg.style.display = visibleCount === 0 ? "block" : "none";
    }

    function updateToolbarButtons() {
      var track = getTrack();
      var idx = getCurrentIndex(track);
      var key = track + ":" + idx;
      var doneMap = loadJSON(KEYS.done, {});
      var savedMap = loadJSON(KEYS.saved, {});

      var doneBtn = document.getElementById("bs-fx-done-btn");
      var isDone = !!doneMap[key];
      doneBtn.textContent = isDone ? "\u2713 Completed" : "Mark Done";
      doneBtn.classList.toggle("is-done", isDone);

      var saveBtn = document.getElementById("bs-fx-save-btn");
      var isSaved = !!savedMap[key];
      saveBtn.textContent = isSaved ? "\u2605 Saved" : "\u2606 Save";
      saveBtn.classList.toggle("is-saved", isSaved);

      // Resume chip if saved last differs from current
      var last = loadJSON(KEYS.last, null);
      var resBtn = document.getElementById("bs-fx-resume-btn");
      if (last && (last.track !== track || last.idx !== idx)) {
        resBtn.style.display = "inline-block";
        resBtn.textContent = "Resume " + (last.track === "linux" ? "Linux" : "DSA") + " #" + (last.idx + 1);
      } else {
        resBtn.style.display = "none";
      }
    }

    function renderQuiz(track, idx) {
      var qList = QUIZZES[track] || [];
      var item = qList[idx];
      var card = document.getElementById("bs-fx-quiz-card");
      if (!item) {
        card.style.display = "none";
        return;
      }
      card.style.display = "block";
      document.getElementById("bs-fx-quiz-title").textContent =
        "Quick Check \u2022 " + (track === "linux" ? "Linux" : "DSA") + " Ch " + (idx + 1);
      document.getElementById("bs-fx-q-text").textContent = item.q;

      var optsEl = document.getElementById("bs-fx-q-opts");
      var whyEl = document.getElementById("bs-fx-q-why");
      optsEl.innerHTML = "";
      whyEl.style.display = "none";
      whyEl.textContent = "";

      var qMap = loadJSON(KEYS.quiz, {});
      var key = track + ":" + idx;
      var savedAns = qMap[key];

      item.opts.forEach(function (label, oIdx) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "bs-fx-q-opt";
        b.textContent = String.fromCharCode(65 + oIdx) + ". " + label;
        if (savedAns && savedAns.picked === oIdx) {
          b.classList.add(oIdx === item.ans ? "is-right" : "is-wrong");
        } else if (savedAns && oIdx === item.ans) {
          b.classList.add("is-right");
        }
        b.addEventListener("click", function () {
          var map = loadJSON(KEYS.quiz, {});
          map[key] = { picked: oIdx, ok: oIdx === item.ans };
          saveJSON(KEYS.quiz, map);
          if (oIdx === item.ans) {
            bumpStreak();
            updateSidebarUI();
          }
          renderQuiz(track, idx);
        });
        optsEl.appendChild(b);
      });

      if (savedAns !== undefined) {
        whyEl.style.display = "block";
        whyEl.textContent = (savedAns.ok ? "\u2713 Correct! " : "\u2717 Not quite. ") + item.why;
      }
    }

    var noteSaveTimer = null;
    function renderNotes(track, idx) {
      var key = track + ":" + idx;
      var notesMap = loadJSON(KEYS.notes, {});
      var entry = notesMap[key] || { text: "", ts: "" };
      var area = document.getElementById("bs-fx-note-area");
      var status = document.getElementById("bs-fx-note-status");
      var count = document.getElementById("bs-fx-note-count");
      document.getElementById("bs-fx-notes-title").textContent =
        "Personal Study Notes \u2022 " + (track === "linux" ? "Linux" : "DSA") + " Ch " + (idx + 1);
      if (area.dataset.bsKey !== key) {
        area.dataset.bsKey = key;
        area.value = entry.text || "";
      }
      status.textContent = entry.ts ? "Saved " + entry.ts : "Auto-saves locally";
      count.textContent = (area.value || "").length + " chars";
    }

    function updateScrollProgress() {
      var pct = 0;
      if (scrollWell && scrollWell.scrollHeight > scrollWell.clientHeight + 4) {
        pct = Math.min(100, Math.max(0, (scrollWell.scrollTop / (scrollWell.scrollHeight - scrollWell.clientHeight)) * 100));
      } else {
        var maxDoc = document.documentElement.scrollHeight - window.innerHeight;
        if (maxDoc > 4) pct = Math.min(100, Math.max(0, (window.scrollY / maxDoc) * 100));
      }
      scrollBar.style.width = pct.toFixed(1) + "%";
    }

    function syncAll(force) {
      var track = getTrack();
      var idx = getCurrentIndex(track);
      var paper = getActivePaper(track);
      var sig = track + ":" + idx + ":" + (paper ? (paper.textContent || "").length : 0);

      applyPaperThemeAndZoom();
      addCopyButtons(paper);
      updateSidebarUI();
      updateToolbarButtons();
      updateScrollProgress();

      if (force || state.lastSig !== sig) {
        if (state.lastSig && state.lastSig.split(":")[0] + ":" + state.lastSig.split(":")[1] !== track + ":" + idx) {
          stopTTS();
        }
        state.lastSig = sig;
        updateReadTime(paper);
        renderQuiz(track, idx);
        renderNotes(track, idx);

        // Save last visited (unless we just landed and resume button wants to show)
        if (force !== "init") {
          saveJSON(KEYS.last, { track: track, idx: idx });
          updateToolbarButtons();
        }
      }
    }

    function jumpTo(track, idx) {
      if (track === "linux" && getTrack() !== "linux" && linuxTabBtn) {
        linuxTabBtn.click();
      } else if (track === "dsa" && getTrack() !== "dsa" && dsaTabBtn) {
        dsaTabBtn.click();
      }
      setTimeout(function () {
        var items = getChapterItems(track);
        if (items[idx]) items[idx].click();
        setTimeout(function () { syncAll(true); }, 40);
      }, 40);
    }

    function toggleFocus(forceState) {
      var next = typeof forceState === "boolean" ? forceState : !document.body.classList.contains("bs-fx-focus");
      document.body.classList.toggle("bs-fx-focus", next);
      document.getElementById("bs-fx-focus-btn").classList.toggle("is-on", next);
      if (next) showToast("Focus Mode on — press Esc or F to exit");
    }

    // Event bindings: Sidebar search & filter
    var searchInput = document.getElementById("bs-fx-search");
    var searchClr = document.getElementById("bs-fx-search-clr");
    searchInput.addEventListener("input", function () {
      state.query = searchInput.value;
      searchClr.style.display = state.query ? "block" : "none";
      updateSidebarUI();
    });
    searchClr.addEventListener("click", function () {
      searchInput.value = "";
      state.query = "";
      searchClr.style.display = "none";
      updateSidebarUI();
      searchInput.focus();
    });
    sideBox.querySelectorAll(".bs-fx-flt").forEach(function (btn) {
      btn.addEventListener("click", function () {
        sideBox.querySelectorAll(".bs-fx-flt").forEach(function (b) { b.classList.remove("is-on"); });
        btn.classList.add("is-on");
        state.filter = btn.getAttribute("data-flt");
        updateSidebarUI();
      });
    });

    // Event bindings: Toolbar actions
    document.getElementById("bs-fx-done-btn").addEventListener("click", function () {
      var track = getTrack();
      var idx = getCurrentIndex(track);
      var key = track + ":" + idx;
      var map = loadJSON(KEYS.done, {});
      map[key] = !map[key];
      saveJSON(KEYS.done, map);
      if (map[key]) {
        bumpStreak();
        showToast("Chapter marked completed!");
      }
      updateSidebarUI();
      updateToolbarButtons();
    });

    document.getElementById("bs-fx-save-btn").addEventListener("click", function () {
      var track = getTrack();
      var idx = getCurrentIndex(track);
      var key = track + ":" + idx;
      var map = loadJSON(KEYS.saved, {});
      map[key] = !map[key];
      saveJSON(KEYS.saved, map);
      showToast(map[key] ? "Saved to bookmarks" : "Removed bookmark");
      updateSidebarUI();
      updateToolbarButtons();
    });

    document.getElementById("bs-fx-link-btn").addEventListener("click", function () {
      var track = getTrack();
      var idx = getCurrentIndex(track);
      var url = window.location.href.split("#")[0] + "#" + track + "-ch" + (idx + 1);
      copyText(url, function () { showToast("Link copied: #" + track + "-ch" + (idx + 1)); });
    });

    document.getElementById("bs-fx-resume-btn").addEventListener("click", function () {
      var last = loadJSON(KEYS.last, null);
      if (last) jumpTo(last.track, last.idx);
    });

    document.getElementById("bs-fx-focus-btn").addEventListener("click", function () { toggleFocus(); });

    document.getElementById("bs-fx-tts-btn").addEventListener("click", function () {
      if (!window.speechSynthesis) {
        showToast("Read Aloud not supported in this browser");
        return;
      }
      if (state.speaking) {
        stopTTS();
        return;
      }
      var paper = getActivePaper(getTrack());
      if (!paper) return;
      var clone = paper.cloneNode(true);
      clone.querySelectorAll(".bs-fx-copy-btn, .bs-lh-pager").forEach(function (el) { el.remove(); });
      var txt = (clone.textContent || "").replace(/\s+/g, " ").trim();
      var utt = new SpeechSynthesisUtterance(txt);
      utt.rate = 1;
      utt.onend = stopTTS;
      utt.onerror = stopTTS;
      state.speaking = true;
      var btn = document.getElementById("bs-fx-tts-btn");
      btn.textContent = "Stop";
      btn.classList.add("is-on");
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utt);
    });

    toolbar.querySelectorAll("[data-ptheme]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.paperTheme = btn.getAttribute("data-ptheme");
        localStorage.setItem(KEYS.paperTheme, state.paperTheme);
        applyPaperThemeAndZoom();
      });
    });

    document.getElementById("bs-fx-zm-out").addEventListener("click", function () {
      state.zoom = Math.max(85, state.zoom - 5);
      localStorage.setItem(KEYS.zoom, String(state.zoom));
      applyPaperThemeAndZoom();
    });
    document.getElementById("bs-fx-zm-in").addEventListener("click", function () {
      state.zoom = Math.min(130, state.zoom + 5);
      localStorage.setItem(KEYS.zoom, String(state.zoom));
      applyPaperThemeAndZoom();
    });

    // Pomodoro timer
    var pomoBtn = document.getElementById("bs-fx-pomo-btn");
    function renderPomo() {
      var mm = String(Math.floor(state.pomoSecs / 60)).padStart(2, "0");
      var ss = String(state.pomoSecs % 60).padStart(2, "0");
      pomoBtn.textContent = mm + ":" + ss + (state.pomoRunning ? " \u23F8" : " \u25B6");
      pomoBtn.classList.toggle("is-on", state.pomoRunning);
    }
    pomoBtn.addEventListener("click", function () {
      if (state.pomoRunning) {
        clearInterval(state.pomoTimer);
        state.pomoRunning = false;
      } else {
        state.pomoRunning = true;
        state.pomoTimer = setInterval(function () {
          state.pomoSecs--;
          if (state.pomoSecs <= 0) {
            clearInterval(state.pomoTimer);
            state.pomoRunning = false;
            playBeep();
            state.pomoMode = state.pomoMode === "work" ? "break" : "work";
            state.pomoSecs = state.pomoMode === "work" ? 25 * 60 : 5 * 60;
            showToast(state.pomoMode === "break" ? "Study session done! Take a 5 min break." : "Break over! Ready for 25 min?");
          }
          renderPomo();
        }, 1000);
      }
      renderPomo();
    });
    pomoBtn.addEventListener("contextmenu", function (e) {
      e.preventDefault();
      clearInterval(state.pomoTimer);
      state.pomoRunning = false;
      state.pomoMode = state.pomoMode === "work" ? "break" : "work";
      state.pomoSecs = state.pomoMode === "work" ? 25 * 60 : 5 * 60;
      renderPomo();
      showToast("Switched timer to " + (state.pomoMode === "work" ? "25 min Focus" : "5 min Break"));
    });

    // Quiz Retry
    document.getElementById("bs-fx-quiz-reset").addEventListener("click", function () {
      var track = getTrack();
      var idx = getCurrentIndex(track);
      var map = loadJSON(KEYS.quiz, {});
      delete map[track + ":" + idx];
      saveJSON(KEYS.quiz, map);
      renderQuiz(track, idx);
    });

    // Notes auto-save & export
    var noteArea = document.getElementById("bs-fx-note-area");
    noteArea.addEventListener("input", function () {
      document.getElementById("bs-fx-note-count").textContent = noteArea.value.length + " chars";
      var key = noteArea.dataset.bsKey || (getTrack() + ":" + getCurrentIndex(getTrack()));
      clearTimeout(noteSaveTimer);
      noteSaveTimer = setTimeout(function () {
        var map = loadJSON(KEYS.notes, {});
        var now = new Date();
        var stamp = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
        map[key] = { text: noteArea.value, ts: stamp };
        saveJSON(KEYS.notes, map);
        document.getElementById("bs-fx-note-status").textContent = "Saved " + stamp;
      }, 280);
    });

    function exportAllNotesTxt() {
      var notesMap = loadJSON(KEYS.notes, {});
      var keys = Object.keys(notesMap).filter(function (k) { return (notesMap[k].text || "").trim().length > 0; }).sort();
      if (!keys.length) {
        showToast("No saved notes yet");
        return;
      }
      var lines = ["BLACKSTROKE LEARN HUB — PERSONAL STUDY NOTES", "Exported: " + new Date().toLocaleString(), ""];
      keys.forEach(function (k) {
        var parts = k.split(":");
        lines.push("=== " + parts[0].toUpperCase() + " — Chapter " + (parseInt(parts[1], 10) + 1) + " ===");
        lines.push(notesMap[k].text.trim());
        lines.push("");
      });
      var blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "blackstroke-study-notes.txt";
      a.click();
      showToast("Notes exported!");
    }
    document.getElementById("bs-fx-export-notes").addEventListener("click", exportAllNotesTxt);

    // Glossary Modal
    function openGlossary() {
      activeModal = "glossary";
      document.getElementById("bs-fx-modal-title").textContent = "DSA & Linux Quick Glossary (" + GLOSSARY.length + " terms)";
      var body = document.getElementById("bs-fx-modal-body");
      body.innerHTML =
        '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px;">' +
          '<input id="bs-fx-g-search" type="text" placeholder="Search terms or definitions..." style="flex:1;min-width:180px;padding:7px 10px;border-radius:7px;border:1px solid rgba(255,255,255,0.16);background:#0b0b0e;color:#f4f4f5;font-size:0.82rem;outline:none;" />' +
          '<button type="button" class="bs-fx-btn is-on" data-gcat="All">All</button>' +
          '<button type="button" class="bs-fx-btn" data-gcat="DSA">DSA</button>' +
          '<button type="button" class="bs-fx-btn" data-gcat="Linux">Linux</button>' +
        '</div>' +
        '<div id="bs-fx-g-list"></div>';

      var curCat = "All";
      var gSearch = document.getElementById("bs-fx-g-search");
      var gList = document.getElementById("bs-fx-g-list");

      function draw() {
        var q = gSearch.value.toLowerCase().trim();
        gList.innerHTML = "";
        GLOSSARY.filter(function (g) {
          return (curCat === "All" || g.cat === curCat) && (!q || g.term.toLowerCase().indexOf(q) !== -1 || g.def.toLowerCase().indexOf(q) !== -1);
        }).forEach(function (g) {
          var div = document.createElement("div");
          div.className = "bs-fx-g-item";
          div.innerHTML =
            '<div class="bs-fx-g-top"><span class="bs-fx-g-term"></span><span class="bs-fx-g-cat"></span></div>' +
            '<div class="bs-fx-g-def"></div>';
          div.querySelector(".bs-fx-g-term").textContent = g.term;
          div.querySelector(".bs-fx-g-cat").textContent = g.cat;
          div.querySelector(".bs-fx-g-def").textContent = g.def;
          gList.appendChild(div);
        });
      }

      gSearch.addEventListener("input", draw);
      body.querySelectorAll("[data-gcat]").forEach(function (b) {
        b.addEventListener("click", function () {
          body.querySelectorAll("[data-gcat]").forEach(function (x) { x.classList.remove("is-on"); });
          b.classList.add("is-on");
          curCat = b.getAttribute("data-gcat");
          draw();
        });
      });

      draw();
      modalBg.classList.add("is-open");
      setTimeout(function () { gSearch.focus(); }, 30);
    }
    document.getElementById("bs-fx-glossary-btn").addEventListener("click", openGlossary);

    // Flashcard Drill Modal
    function openCards() {
      activeModal = "cards";
      document.getElementById("bs-fx-modal-title").textContent = "Flashcard Drill Mode";
      var body = document.getElementById("bs-fx-modal-body");
      body.innerHTML =
        '<div style="display:flex;justify-content:space-between;align-items:center;font-size:0.8rem;color:#a1a1aa;">' +
          '<span id="bs-fx-fc-pos">Card 1 / ' + GLOSSARY.length + '</span>' +
          '<span id="bs-fx-fc-mastered">0 mastered</span>' +
        '</div>' +
        '<div class="bs-fx-fc-scene">' +
          '<div class="bs-fx-fc-slider" id="bs-fx-fc-slider">' +
            '<div class="bs-fx-fc-stage" id="bs-fx-fc-stage">' +
              '<div class="bs-fx-fc-face bs-fx-fc-front">' +
                '<div class="bs-fx-fc-label" id="bs-fx-fc-front-lbl">Term</div>' +
                '<div class="bs-fx-fc-main" id="bs-fx-fc-front-main"></div>' +
                '<div class="bs-fx-fc-sub">Click or press Space to flip</div>' +
              '</div>' +
              '<div class="bs-fx-fc-face bs-fx-fc-back">' +
                '<div class="bs-fx-fc-label" id="bs-fx-fc-back-lbl">Definition</div>' +
                '<div class="bs-fx-fc-main" id="bs-fx-fc-back-main"></div>' +
                '<div class="bs-fx-fc-sub">Click or press Space to see term</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;">' +
          '<div style="display:flex;gap:6px;">' +
            '<button type="button" class="bs-fx-btn" id="bs-fx-fc-prev">&larr; Prev</button>' +
            '<button type="button" class="bs-fx-btn" id="bs-fx-fc-next">Next &rarr;</button>' +
          '</div>' +
          '<div style="display:flex;gap:6px;">' +
            '<button type="button" class="bs-fx-btn" id="bs-fx-fc-got">Got It &#10003;</button>' +
            '<button type="button" class="bs-fx-btn" id="bs-fx-fc-shuf">Shuffle</button>' +
            '<button type="button" class="bs-fx-btn" id="bs-fx-fc-rst">Reset</button>' +
          '</div>' +
        '</div>';

      var slider = document.getElementById("bs-fx-fc-slider");
      var stage = document.getElementById("bs-fx-fc-stage");
      var cardBusy = false;

      function drawCard() {
        var gi = state.cardOrder[state.cardIdx];
        var item = GLOSSARY[gi];
        var mastered = loadJSON(KEYS.cards, {});
        var count = Object.keys(mastered).filter(function (k) { return mastered[k]; }).length;
        document.getElementById("bs-fx-fc-pos").textContent = "Card " + (state.cardIdx + 1) + " / " + state.cardOrder.length + " (" + item.cat + ")";
        document.getElementById("bs-fx-fc-mastered").textContent = count + " / " + GLOSSARY.length + " mastered";
        document.getElementById("bs-fx-fc-front-lbl").textContent = "Term \u2022 " + item.cat;
        document.getElementById("bs-fx-fc-front-main").textContent = item.term;
        document.getElementById("bs-fx-fc-back-lbl").textContent = "Definition \u2022 " + item.term;
        document.getElementById("bs-fx-fc-back-main").textContent = item.def;
        stage.classList.toggle("is-flipped", state.cardFlipped);
        stage.classList.toggle("is-mastered", !!mastered[String(gi)]);
        var gotBtn = document.getElementById("bs-fx-fc-got");
        gotBtn.classList.toggle("is-done", !!mastered[String(gi)]);
        gotBtn.textContent = mastered[String(gi)] ? "\u2713 Mastered" : "Got It \u2713";
      }

      function stepCard(dir) {
        if (cardBusy) return;
        cardBusy = true;
        var outCls = dir >= 0 ? "is-out-left" : "is-out-right";
        var prepCls = dir >= 0 ? "is-prep-right" : "is-prep-left";
        slider.classList.add(outCls);
        setTimeout(function () {
          if (dir === 0) {
            for (var i = state.cardOrder.length - 1; i > 0; i--) {
              var j = Math.floor(Math.random() * (i + 1));
              var tmp = state.cardOrder[i];
              state.cardOrder[i] = state.cardOrder[j];
              state.cardOrder[j] = tmp;
            }
            state.cardIdx = 0;
            showToast("Cards shuffled");
          } else {
            state.cardIdx = (state.cardIdx + dir + state.cardOrder.length) % state.cardOrder.length;
          }
          state.cardFlipped = false;
          stage.style.transition = "none";
          drawCard();
          void stage.offsetWidth;
          stage.style.transition = "";
          slider.classList.remove(outCls);
          slider.classList.add(prepCls);
          void slider.offsetWidth;
          slider.classList.remove(prepCls);
          setTimeout(function () { cardBusy = false; }, 240);
        }, 170);
      }

      function flipCard() {
        if (cardBusy) return;
        state.cardFlipped = !state.cardFlipped;
        stage.classList.toggle("is-flipped", state.cardFlipped);
      }

      stage.addEventListener("click", flipCard);
      document.getElementById("bs-fx-fc-prev").addEventListener("click", function () { stepCard(-1); });
      document.getElementById("bs-fx-fc-next").addEventListener("click", function () { stepCard(1); });
      document.getElementById("bs-fx-fc-got").addEventListener("click", function () {
        var gi = String(state.cardOrder[state.cardIdx]);
        var m = loadJSON(KEYS.cards, {});
        m[gi] = !m[gi];
        saveJSON(KEYS.cards, m);
        if (m[gi]) {
          bumpStreak();
          updateSidebarUI();
        }
        drawCard();
      });
      document.getElementById("bs-fx-fc-shuf").addEventListener("click", function () { stepCard(0); });
      document.getElementById("bs-fx-fc-rst").addEventListener("click", function () {
        saveJSON(KEYS.cards, {});
        state.cardFlipped = false;
        drawCard();
      });

      window._bsFxFlipCard = flipCard;
      window._bsFxStepCard = stepCard;
      drawCard();
      modalBg.classList.add("is-open");
    }
    document.getElementById("bs-fx-cards-btn").addEventListener("click", openCards);

    // Shortcuts & Data Modal (?)
    function openHelp() {
      activeModal = "help";
      document.getElementById("bs-fx-modal-title").textContent = "Keyboard Shortcuts & Progress Data";
      var body = document.getElementById("bs-fx-modal-body");
      body.innerHTML =
        '<table class="bs-fx-sc-table">' +
          '<tr><td><span class="bs-fx-kbd">&larr;</span> / <span class="bs-fx-kbd">&rarr;</span></td><td>Previous / Next Chapter</td></tr>' +
          '<tr><td><span class="bs-fx-kbd">/</span></td><td>Focus sidebar chapter search</td></tr>' +
          '<tr><td><span class="bs-fx-kbd">M</span></td><td>Mark current chapter Done / Undo</td></tr>' +
          '<tr><td><span class="bs-fx-kbd">B</span></td><td>Bookmark / Save current chapter</td></tr>' +
          '<tr><td><span class="bs-fx-kbd">F</span></td><td>Toggle Focus / Zen Reading Mode</td></tr>' +
          '<tr><td><span class="bs-fx-kbd">T</span></td><td>Cycle Paper Theme (Light / Sepia / Dark)</td></tr>' +
          '<tr><td><span class="bs-fx-kbd">Shift + P</span></td><td>Print / Save active chapter as PDF</td></tr>' +
          '<tr><td><span class="bs-fx-kbd">?</span></td><td>Open this panel</td></tr>' +
          '<tr><td><span class="bs-fx-kbd">Esc</span></td><td>Close modal or exit Focus Mode</td></tr>' +
        '</table>' +
        '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:16px;">' +
          '<button type="button" class="bs-fx-btn" id="bs-fx-exp-json">Export Progress (.json)</button>' +
          '<button type="button" class="bs-fx-btn" id="bs-fx-exp-txt">Export Notes (.txt)</button>' +
          '<button type="button" class="bs-fx-btn" id="bs-fx-wipe-btn" style="border-color:#7f1d1d;color:#fca5a5;">Reset All Progress</button>' +
        '</div>' +
        '<p style="font-size:0.75rem;color:#a1a1aa;margin-top:12px;">Tip: Shift+Click any terminal Copy button to include command outputs & comments.</p>';

      document.getElementById("bs-fx-exp-json").addEventListener("click", function () {
        var dump = {};
        Object.keys(KEYS).forEach(function (k) { dump[KEYS[k]] = loadJSON(KEYS[k], null); });
        var blob = new Blob([JSON.stringify(dump, null, 2)], { type: "application/json" });
        var a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "blackstroke-learn-progress.json";
        a.click();
        showToast("Progress exported!");
      });
      document.getElementById("bs-fx-exp-txt").addEventListener("click", exportAllNotesTxt);

      var armed = false;
      var wipeBtn = document.getElementById("bs-fx-wipe-btn");
      wipeBtn.addEventListener("click", function () {
        if (!armed) {
          armed = true;
          wipeBtn.textContent = "Click again to wipe all";
          return;
        }
        Object.keys(KEYS).forEach(function (k) { localStorage.removeItem(KEYS[k]); });
        state.paperTheme = "light";
        state.zoom = 100;
        closeModal();
        syncAll(true);
        showToast("All learning progress reset.");
      });

      modalBg.classList.add("is-open");
    }
    document.getElementById("bs-fx-help-btn").addEventListener("click", openHelp);

    // Keyboard Shortcuts
    document.addEventListener("keydown", function (e) {
      var tag = (document.activeElement && document.activeElement.tagName || "").toUpperCase();
      var typing = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";

      if (e.key === "Escape") {
        if (modalBg.classList.contains("is-open")) closeModal();
        else if (document.body.classList.contains("bs-fx-focus")) toggleFocus(false);
        else if (typing) document.activeElement.blur();
        return;
      }

      if (activeModal === "cards" && !typing) {
        if (e.code === "Space") {
          e.preventDefault();
          if (window._bsFxFlipCard) window._bsFxFlipCard();
          return;
        }
        if (e.key === "ArrowLeft" && window._bsFxStepCard) {
          e.preventDefault();
          window._bsFxStepCard(-1);
          return;
        }
        if (e.key === "ArrowRight" && window._bsFxStepCard) {
          e.preventDefault();
          window._bsFxStepCard(1);
          return;
        }
      }

      if (typing || e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.key === "/") {
        e.preventDefault();
        searchInput.focus();
      } else if (e.key === "?") {
        e.preventDefault();
        openHelp();
      } else if (e.key === "f" || e.key === "F") {
        toggleFocus();
      } else if (e.key === "m" || e.key === "M") {
        document.getElementById("bs-fx-done-btn").click();
      } else if (e.key === "b" || e.key === "B") {
        document.getElementById("bs-fx-save-btn").click();
      } else if (e.key === "t" || e.key === "T") {
        var order = ["light", "sepia", "dark"];
        state.paperTheme = order[(order.indexOf(state.paperTheme) + 1) % order.length];
        localStorage.setItem(KEYS.paperTheme, state.paperTheme);
        applyPaperThemeAndZoom();
        showToast("Paper theme: " + state.paperTheme);
      } else if (e.shiftKey && (e.key === "P" || e.key === "p") && printBtn) {
        e.preventDefault();
        printBtn.click();
      } else if (!modalBg.classList.contains("is-open") && (e.key === "ArrowLeft" || e.key === "[")) {
        var t1 = getTrack();
        var i1 = getCurrentIndex(t1);
        if (i1 > 0) jumpTo(t1, i1 - 1);
      } else if (!modalBg.classList.contains("is-open") && (e.key === "ArrowRight" || e.key === "]")) {
        var t2 = getTrack();
        var i2 = getCurrentIndex(t2);
        if (i2 < getChapterItems(t2).length - 1) jumpTo(t2, i2 + 1);
      }
    });

    // Scroll listeners
    if (scrollWell) scrollWell.addEventListener("scroll", updateScrollProgress, { passive: true });
    window.addEventListener("scroll", updateScrollProgress, { passive: true });

    // MutationObserver for chapter & tab switches (loop-safe)
    var obsPending = false;
    function scheduleSync() {
      if (obsPending) return;
      obsPending = true;
      requestAnimationFrame(function () {
        obsPending = false;
        syncAll(false);
      });
    }

    var obs = new MutationObserver(scheduleSync);
    if (dsaPaperEl) obs.observe(dsaPaperEl, { childList: true });
    if (linuxPaperEl) obs.observe(linuxPaperEl, { childList: true });
    if (readerTitleEl) obs.observe(readerTitleEl, { childList: true, characterData: true, subtree: true });
    if (sidebarTitleEl) obs.observe(sidebarTitleEl, { childList: true, characterData: true, subtree: true });

    // Handle deep-link hashes (#dsa-ch3, #linux-ch5)
    var hMatch = (window.location.hash || "").match(/^#(dsa|linux)-ch(\d+)$/i);
    if (hMatch) {
      var targetTrack = hMatch[1].toLowerCase();
      var targetIdx = Math.max(0, parseInt(hMatch[2], 10) - 1);
      jumpTo(targetTrack, targetIdx);
    } else {
      syncAll("init");
    }

    renderPomo();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { setTimeout(function () { initWithRetry(0); }, 60); });
  } else {
    setTimeout(function () { initWithRetry(0); }, 60);
  }
})();