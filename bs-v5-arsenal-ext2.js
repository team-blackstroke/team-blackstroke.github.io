/* BLACK STROKE v5 — ARSENAL BATCH 3 (Features 51-100: 31 tools + Lab/Workspace + Ctrl+K) */
(function () {
  "use strict";

  var TE = new TextEncoder();
  var TD = new TextDecoder("utf-8", { fatal: false });
  function toB(s) { return TE.encode(s); }
  function toS(b) { return TD.decode(b); }
  function escHtml(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }
  function b2hex(b, sep) {
    var out = new Array(b.length);
    for (var i = 0; i < b.length; i++) out[i] = ("0" + b[i].toString(16)).slice(-2);
    return out.join(sep || "");
  }
  function hex2b(s) {
    var c = String(s || "").replace(/\\x/gi, "").replace(/0x/gi, "").replace(/[\s:,;\-_]/g, "");
    if (!c.length) return new Uint8Array(0);
    if (c.length % 2 || !/^[0-9a-fA-F]+$/.test(c)) throw new Error("Invalid hex string.");
    var u = new Uint8Array(c.length / 2);
    for (var i = 0; i < u.length; i++) u[i] = parseInt(c.substr(i * 2, 2), 16);
    return u;
  }
  function parseBI(s) {
    var c = String(s || "").trim().replace(/[,_\s]/g, "");
    if (!c) throw new Error("Empty integer.");
    return BigInt(c);
  }
  function copyText(text, onDone) {
    function fb() {
      var ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", "");
      ta.style.position = "fixed"; ta.style.top = "-9999px";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); } catch (e) {}
      document.body.removeChild(ta);
      if (onDone) onDone();
    }
    if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { if (onDone) onDone(); }, fb);
    } else fb();
  }
  function downloadBlob(data, filename, mime) {
    var blob = data instanceof Blob ? data : new Blob([data], { type: mime || "application/octet-stream" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }
  function loadJSON(key, def) {
    try { var v = JSON.parse(localStorage.getItem(key) || "null"); return v == null ? def : v; } catch (e) { return def; }
  }
  function saveJSON(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
  }

  /* Pure-JS CRC32 */
  var CRC_TAB = new Uint32Array(256);
  (function () {
    for (var i = 0; i < 256; i++) {
      var c = i;
      for (var j = 0; j < 8; j++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      CRC_TAB[i] = c >>> 0;
    }
  })();
  function crc32(bytes, start, end) {
    var c = 0xFFFFFFFF, s = start || 0, e = end == null ? bytes.length : end;
    for (var i = s; i < e; i++) c = CRC_TAB[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  /* Pure-JS MD5 (RFC 1321) */
  var MD5_K = new Uint32Array(64);
  for (var mi = 0; mi < 64; mi++) MD5_K[mi] = Math.floor(Math.abs(Math.sin(mi + 1)) * 4294967296) >>> 0;
  var MD5_S = [7,12,17,22,7,12,17,22,7,12,17,22,7,12,17,22,5,9,14,20,5,9,14,20,5,9,14,20,5,9,14,20,4,11,16,23,4,11,16,23,4,11,16,23,4,11,16,23,6,10,15,21,6,10,15,21,6,10,15,21,6,10,15,21];
  function md5Hex(bytes) {
    var len = bytes.length, pad = ((len + 8) >> 6) * 64 + 64, buf = new Uint8Array(pad);
    buf.set(bytes); buf[len] = 0x80;
    var dv = new DataView(buf.buffer), bl = len * 8;
    dv.setUint32(pad - 8, bl >>> 0, true);
    dv.setUint32(pad - 4, Math.floor(bl / 4294967296) >>> 0, true);
    var a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476, M = new Uint32Array(16);
    for (var o = 0; o < pad; o += 64) {
      for (var j = 0; j < 16; j++) M[j] = dv.getUint32(o + j * 4, true);
      var A = a0, B = b0, C = c0, D = d0;
      for (var i = 0; i < 64; i++) {
        var F, g;
        if (i < 16) { F = (B & C) | (~B & D); g = i; }
        else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) % 16; }
        else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) % 16; }
        else { F = C ^ (B | ~D); g = (7 * i) % 16; }
        var sum = (F + A + MD5_K[i] + M[g]) >>> 0;
        var rot = ((sum << MD5_S[i]) | (sum >>> (32 - MD5_S[i]))) >>> 0;
        A = D; D = C; C = B; B = (B + rot) >>> 0;
      }
      a0 = (a0 + A) >>> 0; b0 = (b0 + B) >>> 0; c0 = (c0 + C) >>> 0; d0 = (d0 + D) >>> 0;
    }
    var out = new Uint8Array(16), odv = new DataView(out.buffer);
    odv.setUint32(0, a0, true); odv.setUint32(4, b0, true); odv.setUint32(8, c0, true); odv.setUint32(12, d0, true);
    return b2hex(out);
  }

  /* Pure-JS SHA-256 */
  var S256H = [], S256K = [];
  (function () {
    var p = 2;
    while (S256K.length < 64) {
      var pr = true;
      for (var d = 2; d * d <= p; d++) if (p % d === 0) { pr = false; break; }
      if (pr) {
        if (S256H.length < 8) S256H.push(Math.floor((Math.sqrt(p) % 1) * 4294967296) >>> 0);
        S256K.push(Math.floor((Math.cbrt(p) % 1) * 4294967296) >>> 0);
      }
      p++;
    }
  })();
  function rr32(x, n) { return ((x >>> n) | (x << (32 - n))) >>> 0; }
  function sha256Hex(bytes) {
    var bl = bytes.length * 8, padLen = ((bytes.length + 8) >> 6) * 64 + 64, buf = new Uint8Array(padLen);
    buf.set(bytes); buf[bytes.length] = 0x80;
    var dv = new DataView(buf.buffer);
    dv.setUint32(padLen - 8, Math.floor(bl / 4294967296) >>> 0, false);
    dv.setUint32(padLen - 4, bl >>> 0, false);
    var H = S256H.slice(), w = new Uint32Array(64);
    for (var o = 0; o < padLen; o += 64) {
      for (var j = 0; j < 16; j++) w[j] = dv.getUint32(o + j * 4, false);
      for (var k = 16; k < 64; k++) {
        var s0 = rr32(w[k-15], 7) ^ rr32(w[k-15], 18) ^ (w[k-15] >>> 3);
        var s1 = rr32(w[k-2], 17) ^ rr32(w[k-2], 19) ^ (w[k-2] >>> 10);
        w[k] = (w[k-16] + s0 + w[k-7] + s1) >>> 0;
      }
      var a=H[0],b=H[1],c=H[2],d=H[3],e=H[4],f=H[5],g=H[6],h=H[7];
      for (var i = 0; i < 64; i++) {
        var S1 = rr32(e, 6) ^ rr32(e, 11) ^ rr32(e, 25);
        var ch = (e & f) ^ (~e & g);
        var t1 = (h + S1 + ch + S256K[i] + w[i]) >>> 0;
        var S0 = rr32(a, 2) ^ rr32(a, 13) ^ rr32(a, 22);
        var mj = (a & b) ^ (a & c) ^ (b & c);
        var t2 = (S0 + mj) >>> 0;
        h=g; g=f; f=e; e=(d+t1)>>>0; d=c; c=b; b=a; a=(t1+t2)>>>0;
      }
      H[0]=(H[0]+a)>>>0;H[1]=(H[1]+b)>>>0;H[2]=(H[2]+c)>>>0;H[3]=(H[3]+d)>>>0;
      H[4]=(H[4]+e)>>>0;H[5]=(H[5]+f)>>>0;H[6]=(H[6]+g)>>>0;H[7]=(H[7]+h)>>>0;
    }
    var out = new Uint8Array(32), odv = new DataView(out.buffer);
    for (var idx = 0; idx < 8; idx++) odv.setUint32(idx * 4, H[idx], false);
    return b2hex(out);
  }

  /* Data tables */
  var ASCII_NAMES = ["NUL","SOH","STX","ETX","EOT","ENQ","ACK","BEL","BS","HT","LF","VT","FF","CR","SO","SI","DLE","DC1","DC2","DC3","DC4","NAK","SYN","ETB","CAN","EM","SUB","ESC","FS","GS","RS","US"];
  var SYSCALLS_X64 = [
    [0,"read","fd, buf, count"],[1,"write","fd, buf, count"],[2,"open","filename, flags, mode"],[3,"close","fd"],
    [4,"stat","filename, statbuf"],[5,"fstat","fd, statbuf"],[6,"lstat","filename, statbuf"],[7,"poll","ufds, nfds, timeout"],
    [8,"lseek","fd, offset, whence"],[9,"mmap","addr, len, prot, flags, fd, off"],[10,"mprotect","start, len, prot"],[11,"munmap","addr, len"],
    [12,"brk","brk"],[16,"ioctl","fd, cmd, arg"],[22,"pipe","fildes"],[32,"dup","fildes"],[33,"dup2","oldfd, newfd"],
    [39,"getpid","void"],[41,"socket","family, type, proto"],[42,"connect","fd, addr, addrlen"],[43,"accept","fd, addr, addrlen"],
    [44,"sendto","fd, buf, len, flags, addr, alen"],[45,"recvfrom","fd, buf, len, flags, addr, alen"],[49,"bind","fd, addr, addrlen"],
    [50,"listen","fd, backlog"],[56,"clone","flags, stack, ptid, ctid, regs"],[57,"fork","void"],[59,"execve","path, argv, envp"],
    [60,"exit","error_code"],[61,"wait4","pid, status, opts, rusage"],[62,"kill","pid, sig"],[63,"uname","buf"],
    [72,"fcntl","fd, cmd, arg"],[78,"getdents","fd, dirent, count"],[79,"getcwd","buf, size"],[80,"chdir","filename"],
    [83,"mkdir","pathname, mode"],[87,"unlink","pathname"],[90,"chmod","filename, mode"],[101,"ptrace","req, pid, addr, data"],
    [102,"getuid","void"],[104,"getgid","void"],[105,"setuid","uid"],[106,"setgid","gid"],[107,"geteuid","void"],[108,"getegid","void"],
    [110,"getppid","void"],[157,"prctl","opt, arg2, arg3, arg4, arg5"],[158,"arch_prctl","code, addr"],[186,"gettid","void"],
    [217,"getdents64","fd, dirent, count"],[228,"clock_gettime","which, tp"],[231,"exit_group","error_code"],
    [257,"openat","dfd, filename, flags, mode"],[262,"newfstatat","dfd, filename, statbuf, flag"],[292,"dup3","oldfd, newfd, flags"],
    [293,"pipe2","fildes, flags"],[317,"seccomp","op, flags, uargs"],[318,"getrandom","buf, count, flags"],
    [319,"memfd_create","uname, flags"],[321,"bpf","cmd, attr, size"],[322,"execveat","dfd, path, argv, envp, flags"],
    [425,"io_uring_setup","entries, params"],[434,"pidfd_open","pid, flags"],[435,"clone3","uargs, size"],
    [436,"close_range","fd, max_fd, flags"],[437,"openat2","dfd, path, how, size"]
  ];

  var PORTS_DB = [
    [7,"TCP/UDP","Echo","Banner/reflection check"],[20,"TCP","FTP-Data","Passive/active data channel"],[21,"TCP","FTP","Anonymous login, SITE commands, file upload"],
    [22,"TCP","SSH","Creds, key reuse, authorized_keys, agent fwd"],[23,"TCP","Telnet","Cleartext creds, banner, escape cmds"],[25,"TCP","SMTP","VRFY/EXPN users, open relay, spoof"],
    [42,"UDP","WINS","Legacy NetBIOS naming"],[43,"TCP","WHOIS","Domain/IP record dump"],[49,"TCP","TACACS+","Auth server"],
    [53,"TCP/UDP","DNS","AXFR zone transfer, TXT records, subdomains"],[67,"UDP","DHCP","Server lease info"],[69,"UDP","TFTP","No-auth file read/write"],
    [79,"TCP","Finger","Enumerate usernames"],[80,"TCP","HTTP","Dirs, APIs, source leaks, headers, vhosts"],[81,"TCP","HTTP-Alt","Admin panel / proxy"],
    [88,"TCP/UDP","Kerberos","AS-REP roast, Kerberoast, user enum"],[102,"TCP","S7comm","ICS PLC"],[110,"TCP","POP3","Cleartext mail dump"],
    [111,"TCP/UDP","RPCbind","rpcinfo -p, NFS share hint"],[113,"TCP","Ident","Username disclosure"],[119,"TCP","NNTP","Usenet posts"],
    [123,"UDP","NTP","Clock drift / monlist"],[135,"TCP","MSRPC","Endpoint mapper, DCOM"],[137,"UDP","NetBIOS-NS","Hostname/workgroup enum"],
    [138,"UDP","NetBIOS-DGM","Legacy Windows"],[139,"TCP","NetBIOS-SSN","SMB over NetBIOS"],[143,"TCP","IMAP","Mail folders / creds"],
    [161,"UDP","SNMP","snmpwalk public/private community"],[162,"UDP","SNMPTrap","Trap collector"],[179,"TCP","BGP","Routing daemon"],
    [194,"TCP","IRC","Channels, UnrealIRCd"],[389,"TCP/UDP","LDAP","Base DN, anon bind, AD users/desc"],[443,"TCP","HTTPS","TLS cert SANs, vhosts, web enum"],
    [445,"TCP","SMB","Null session, shares, EternalBlue, nxc"],[464,"TCP/UDP","Kpasswd","Kerberos password change"],[465,"TCP","SMTPS","Encrypted SMTP"],
    [500,"UDP","ISAKMP/IKE","VPN aggressive mode PSK hash"],[502,"TCP","Modbus","ICS coils/registers"],[512,"TCP","Rexec","Legacy remote exec"],
    [513,"TCP","Rlogin","Trusted host login"],[514,"TCP/UDP","RSH/Syslog","rsh no-pass / logs"],[515,"TCP","LPD","Printer queue"],
    [520,"UDP","RIP","Routing updates"],[548,"TCP","AFP","Apple file share"],[554,"TCP","RTSP","Camera/media streams"],
    [587,"TCP","SMTP-Sub","Authenticated mail"],[593,"TCP","RPC-HTTP","Exchange/MSRPC"],[623,"UDP","IPMI","Cipher 0, RAKP hash dump"],
    [631,"TCP","IPP/CUPS","Printer admin / jobs"],[636,"TCP","LDAPS","TLS LDAP"],[873,"TCP","Rsync","Anon module list/pull"],
    [902,"TCP","VMware","vCenter/ESXi auth"],[990,"TCP","FTPS","TLS FTP"],[993,"TCP","IMAPS","TLS IMAP"],[995,"TCP","POP3S","TLS POP3"],
    [1080,"TCP","SOCKS","Open proxy"],[1099,"TCP","Java RMI","Deserialization gadgets"],[1194,"UDP","OpenVPN","VPN endpoint"],
    [1433,"TCP","MSSQL","xp_cmdshell, sa creds, linked servers"],[1434,"UDP","MSSQL-Browser","Instance discovery"],[1521,"TCP","Oracle DB","SID enum, default creds"],
    [1723,"TCP","PPTP","Weak MS-CHAPv2"],[1883,"TCP","MQTT","Anon pub/sub topic '#'!"],[2049,"TCP/UDP","NFS","showmount -e, no_root_squash"],
    [2082,"TCP","cPanel","Hosting panel"],[2083,"TCP","cPanel-SSL","TLS panel"],[2086,"TCP","WHM","Host manager"],
    [2121,"TCP","FTP-Alt","Alt FTP"],[2181,"TCP","ZooKeeper","Unauth znode dump"],[2222,"TCP","SSH-Alt","Alt SSH / container"],
    [2375,"TCP","Docker API","Unauth container escape to root"],[2376,"TCP","Docker TLS","mTLS API"],[2483,"TCP","Oracle SSL","Encrypted DB"],
    [3000,"TCP","Node/Grafana","Dev app, API, Grafana LFI"],[3128,"TCP","Squid Proxy","HTTP proxy / pivot"],[3268,"TCP","AD GC LDAP","Global Catalog"],
    [3269,"TCP","AD GC LDAPS","TLS Global Catalog"],[3306,"TCP","MySQL","Default creds, INTO OUTFILE, UDF"],[3389,"TCP","RDP","Creds, BlueKeep, NLA check"],
    [3632,"TCP","distccd","RCE CVE-2004-2687"],[3690,"TCP","SVN","Source history checkout"],[4000,"TCP","Dev Web","Alt HTTP app"],
    [4369,"TCP","epmd","Erlang cookie enum"],[4444,"TCP","Metasploit","Common reverse listener"],[4505,"TCP","SaltStack","Minion pub"],
    [4786,"TCP","Cisco Smart","Smart Install"],[4848,"TCP","GlassFish","Admin console"],[5000,"TCP","Flask/Registry","Werkzeug PIN / Docker reg"],
    [5001,"TCP","Web/API","Alt Flask/Synology"],[5060,"TCP/UDP","SIP","VoIP enum"],[5222,"TCP","XMPP","Chat server"],
    [5432,"TCP","PostgreSQL","COPY FROM PROGRAM, creds"],[5555,"TCP","ADB","Android Debug Bridge shell"],[5601,"TCP","Kibana","ELK dashboard"],
    [5672,"TCP","AMQP/RabbitMQ","Message queue"],[5900,"TCP","VNC","Weak pass / no auth screen"],[5984,"TCP","CouchDB","Unauth JSON DB"],
    [5985,"TCP","WinRM HTTP","evil-winrm shell"],[5986,"TCP","WinRM HTTPS","TLS evil-winrm"],[6000,"TCP","X11","Open screenshot/keylog"],
    [6379,"TCP","Redis","No-auth CONFIG / SSH key write"],[6443,"TCP","K8s API","Kubernetes API"],[6667,"TCP","IRC","Alt IRC"],
    [7001,"TCP","WebLogic","Java deser / admin"],[7070,"TCP","AnyDesk/Web","Remote desktop"],[7474,"TCP","Neo4j","Cypher HTTP"],
    [7687,"TCP","Neo4j Bolt","Graph DB"],[8000,"TCP","HTTP-Alt","Python http.server / Django"],[8008,"TCP","HTTP-Alt","Proxy / admin"],
    [8009,"TCP","AJP13","Tomcat Ghostcat LFI"],[8010,"TCP","HTTP-Alt","Web app"],[8069,"TCP","Odoo","ERP"],
    [8080,"TCP","HTTP-Proxy","Tomcat manager, Jenkins, Burp"],[8081,"TCP","HTTP-Alt","Alt web"],[8082,"TCP","HTTP-Alt","Alt web"],
    [8086,"TCP","InfluxDB","Time-series API"],[8088,"TCP","Hadoop/Web","YARN unauth"],[8090,"TCP","Confluence","OGNL / admin"],
    [8161,"TCP","ActiveMQ","Console / RCE"],[8180,"TCP","Tomcat-Alt","Manager WAR upload"],[8200,"TCP","Vault","HashiCorp Vault"],
    [8333,"TCP","Bitcoin","Node RPC"],[8443,"TCP","HTTPS-Alt","TLS panel"],[8500,"TCP","Consul","Service RCE"],
    [8800,"TCP","Web-Alt","Admin panel"],[8834,"TCP","Nessus","Scanner UI"],[8888,"TCP","Jupyter/HTTP","Notebooks / tokens"],
    [8983,"TCP","Solr","Admin / Log4Shell"],[9000,"TCP","PHP-FPM/Portainer","FastCGI / Sonar / MinIO"],[9001,"TCP","Tor/MinIO","Alt API"],
    [9042,"TCP","Cassandra","CQL unauth"],[9090,"TCP","Prometheus/Cockpit","Metrics / shell"],[9092,"TCP","Kafka","Broker"],
    [9100,"TCP","JetDirect","Raw printer"],[9200,"TCP","Elasticsearch","Unauth REST _cat/indices"],[9300,"TCP","ES Transport","Cluster node"],
    [9418,"TCP","Git Daemon","Unauth git clone"],[9999,"TCP","Abyss/CTF","Common CTF nc service"],[10000,"TCP","Webmin","Admin CGI"],
    [10250,"TCP","Kubelet","Unauth /run exec"],[11211,"TCP","Memcached","Dump keys via stats/items"],[15672,"TCP","RabbitMQ UI","guest/guest"],
    [20490,"TCP","Alt NFS","Storage"],[27017,"TCP","MongoDB","No-auth DB dump"],[28017,"TCP","Mongo HTTP","Legacy status"],
    [32400,"TCP","Plex","Media API"],[49152,"TCP","Win RPC Ephem","Dynamic RPC"],[50000,"TCP","Jenkins/SAP","JNLP agent"],
    [50070,"TCP","HDFS NameNode","Hadoop browser"],[65535,"TCP","High Port","Check custom CTF service"]
  ];

  var MORSE = {
    A:".-",B:"-...",C:"-.-.",D:"-..",E:".",F:"..-.",G:"--.",H:"....",I:"..",J:".---",K:"-.-",L:".-..",
    M:"--",N:"-.",O:"---",P:".--.",Q:"--.-",R:".-.",S:"...",T:"-",U:"..-",V:"...-",W:".--",X:"-..-",Y:"-.--",Z:"--..",
    "0":"-----","1":".----","2":"..---","3":"...--","4":"....-","5":".....","6":"-....","7":"--...","8":"---..","9":"----.",
    ".":".-.-.-",",":"--..--","?":"..--..","'":".----.","!":"-.-.--","/":"-..-.",":":"---...",";":"-.-.-.","=":"-...-",
    "+":".-.-.","-":"-....-","_":"..--.-",'"':".-..-.", "@":".--.-.","{":"-.--.","}":"-.--.-"
  };

  /* Homoglyph map (Cyrillic/Greek/Fullwidth -> ASCII) */
  var HOMO = {
    "\u0430":"a","\u0435":"e","\u043E":"o","\u0440":"p","\u0441":"c","\u0443":"y","\u0445":"x","\u0456":"i","\u0458":"j","\u0455":"s","\u04BB":"h","\u043A":"k","\u043C":"m","\u0442":"t","\u0432":"b",
    "\u0410":"A","\u0412":"B","\u0415":"E","\u041A":"K","\u041C":"M","\u041D":"H","\u041E":"O","\u0420":"P","\u0421":"C","\u0422":"T","\u0423":"Y","\u0425":"X","\u0406":"I","\u0408":"J","\u0405":"S",
    "\u03B1":"a","\u03B5":"e","\u03BF":"o","\u03C1":"p","\u03BD":"v","\u03B9":"i","\u03BA":"k","\u03C7":"x","\u0391":"A","\u0392":"B","\u0395":"E","\u0397":"H","\u0399":"I","\u039A":"K","\u039C":"M","\u039D":"N","\u039F":"O","\u03A1":"P","\u03A4":"T","\u03A7":"X","\u03A5":"Y","\u0396":"Z",
    "\u2010":"-","\u2011":"-","\u2012":"-","\u2013":"-","\u2014":"-","\u2212":"-"
  };

  /* Smart auto-detect helper (Feature 93) */
  function detectInput(s) {
    var t = String(s || "").trim(), out = [];
    if (!t) return out;
    if (/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]*$/.test(t) && t.indexOf("eyJ") === 0) out.push({ label: "JWT Token", q: "JWT" });
    if (/^\.?eJw[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/.test(t)) out.push({ label: "Flask Signed Cookie", q: "Flask Cookie" });
    if (/-----BEGIN [A-Z ]*KEY-----/.test(t)) out.push({ label: "PEM Key", q: "PEM" });
    if (/^[0-9a-fA-F]{32}$/.test(t)) out.push({ label: "32-hex (MD5/NTLM)", q: "Hash" });
    if (/^[0-9a-fA-F]{40}$/.test(t)) out.push({ label: "40-hex (SHA-1)", q: "Hash" });
    if (/^[0-9a-fA-F]{64}$/.test(t)) out.push({ label: "64-hex (SHA-256)", q: "Hash" });
    if (/^[0-9a-fA-F]{96}$/.test(t)) out.push({ label: "96-hex (SHA-384)", q: "SHA-384" });
    if (/^[0-9a-fA-F]{128}$/.test(t)) out.push({ label: "128-hex (SHA-512)", q: "SHA-512" });
    if (/^(\d{1,3}\.){3}\d{1,3}$/.test(t)) out.push({ label: "IPv4 Address", q: "SSRF Alternative IP" });
    if (t.indexOf(":") >= 0 && /^[0-9a-fA-F:]+$/.test(t) && t.split(":").length >= 3) out.push({ label: "IPv6 Address", q: "IPv6" });
    if (/^[\s.\-\/]+$/.test(t) && (t.indexOf(".") >= 0 || t.indexOf("-") >= 0)) out.push({ label: "Morse Code", q: "Morse" });
    if (/^0x[0-9a-fA-F]{8,16}$/.test(t)) out.push({ label: "Hex Pointer / EIP", q: "Cyclic Offset" });
    if (/^[\+\-\[\]<>.,\s]+$/.test(t) && t.length >= 6 && (t.indexOf("+") >= 0 || t.indexOf("[") >= 0)) out.push({ label: "Brainfuck Code", q: "Brainfuck" });
    if (/Ook[\.\?!]/i.test(t)) out.push({ label: "Ook! Esoteric Code", q: "Ook" });
    if (/^[\s\t\r\n]+$/.test(s) && s.length >= 8) out.push({ label: "Whitespace / Snow", q: "Whitespace" });
    if (/[\u200B-\u200F\uFEFF]/.test(s)) out.push({ label: "Zero-Width Chars", q: "Zero-Width" });
    if (/^curl\s+/i.test(t)) out.push({ label: "curl Command", q: "curl" });
    if (/^xn--/i.test(t) || /\.xn--/i.test(t)) out.push({ label: "Punycode Domain", q: "Punycode" });
    if (/^[0-9a-fA-F\s:]+$/.test(t) && t.replace(/[\s:]/g, "").length >= 6 && t.replace(/[\s:]/g, "").length % 2 === 0) out.push({ label: "Hex Bytes", q: "Hex" });
    if (/^[A-Za-z0-9+/]+={0,2}$/.test(t.replace(/\s+/g, "")) && t.replace(/\s+/g, "").length >= 8 && t.replace(/\s+/g, "").length % 4 === 0) out.push({ label: "Base64 Candidate", q: "Base64" });
    if (/%[0-9a-fA-F]{2}/.test(t)) out.push({ label: "URL-Encoded", q: "URL" });
    return out;
  }

  /* Brainfuck safe interpreter (Feature 81 & 82) */
  function runBF(code, stdin, maxSteps) {
    var src = code.replace(/[^><+\-.,\[\]]/g, ""), st = [], jmp = {};
    for (var i = 0; i < src.length; i++) {
      if (src[i] === "[") st.push(i);
      else if (src[i] === "]") { if (!st.length) throw new Error("Unmatched ']' at " + i); var o = st.pop(); jmp[o] = i; jmp[i] = o; }
    }
    if (st.length) throw new Error("Unmatched '['.");
    var tape = new Uint8Array(30000), ptr = 0, pc = 0, ip = 0, out = [], steps = 0, cap = maxSteps || 200000;
    while (pc < src.length && steps < cap) {
      var op = src[pc];
      if (op === ">") ptr = (ptr + 1) % 30000;
      else if (op === "<") ptr = (ptr + 29999) % 30000;
      else if (op === "+") tape[ptr] = (tape[ptr] + 1) & 255;
      else if (op === "-") tape[ptr] = (tape[ptr] + 255) & 255;
      else if (op === ".") out.push(tape[ptr]);
      else if (op === ",") tape[ptr] = ip < stdin.length ? (stdin.charCodeAt(ip++) & 255) : 0;
      else if (op === "[" && tape[ptr] === 0) pc = jmp[pc];
      else if (op === "]" && tape[ptr] !== 0) pc = jmp[pc];
      pc++; steps++;
    }
    var nz = [];
    for (var t = 0; t < 64; t++) if (tape[t]) nz.push("[" + t + "]=" + tape[t]);
    return {
      text: toS(new Uint8Array(out)),
      steps: steps,
      capped: steps >= cap,
      tape: nz.length ? nz.join(" ") : "(cells 0..63 all 0)"
    };
  }

  /* ASCII QR Grid Decoder (Feature 70) */
  function decodeAsciiQR(raw) {
    var lines = raw.replace(/\r/g, "").split("\n").filter(function (l) { return l.trim().length > 0; });
    if (!lines.length) throw new Error("Paste an ASCII/block QR grid.");
    var isHalf = lines.some(function (l) { return /[\u2580\u2584]/.test(l); });
    var rows = [];
    function isDark(ch) { return ch === "\u2588" || ch === "\u2593" || ch === "#" || ch === "1" || ch === "X" || ch === "x" || ch === "*"; }
    if (isHalf) {
      lines.forEach(function (ln) {
        var rTop = [], rBot = [];
        for (var i = 0; i < ln.length; i++) {
          var c = ln[i];
          if (c === "\u2588") { rTop.push(1); rBot.push(1); }
          else if (c === "\u2580") { rTop.push(1); rBot.push(0); }
          else if (c === "\u2584") { rTop.push(0); rBot.push(1); }
          else { rTop.push(0); rBot.push(0); }
        }
        rows.push(rTop, rBot);
      });
    } else {
      var minW = lines[0].length, isDbl = false;
      if (lines[0].length > lines.length * 1.6) isDbl = true;
      lines.forEach(function (ln) {
        var r = [];
        for (var i = 0; i < ln.length; i += (isDbl ? 2 : 1)) r.push(isDark(ln[i]) ? 1 : 0);
        rows.push(r);
      });
    }
    var r0 = rows.length, c0 = Math.max.apply(null, rows.map(function (r) { return r.length; }));
    rows.forEach(function (r) { while (r.length < c0) r.push(0); });
    /* Trim quiet zone */
    var top = 0, bot = r0 - 1, lft = 0, rgt = c0 - 1;
    function rowEmpty(y) { return rows[y].every(function (v) { return v === 0; }); }
    function colEmpty(x) { return rows.every(function (r) { return r[x] === 0; }); }
    while (top < bot && rowEmpty(top)) top++;
    while (bot > top && rowEmpty(bot)) bot--;
    while (lft < rgt && colEmpty(lft)) lft++;
    while (rgt > lft && colEmpty(rgt)) rgt--;
    var mat = [];
    for (var y = top; y <= bot; y++) mat.push(rows[y].slice(lft, rgt + 1));
    var size = mat.length, width = mat[0] ? mat[0].length : 0;
    if (size !== width) {
      if (mat.some(function (r) { return r.length !== size; }) && Math.abs(width - size) <= 2) {
        size = Math.min(size, width);
      } else {
        throw new Error("Cropped QR is " + size + "x" + width + " (expected square 21x21, 25x25, 29x29...).");
      }
    }
    if ((size - 17) % 4 !== 0 || size < 21 || size > 45) {
      throw new Error("Unsupported QR module size: " + size + "x" + size + " (supports versions 1..7).");
    }
    var ver = (size - 17) / 4;
    var fmtCoords = [[8,0],[8,1],[8,2],[8,3],[8,4],[8,5],[8,7],[8,8],[7,8],[5,8],[4,8],[3,8],[2,8],[1,8],[0,8]];
    var fmt = 0;
    fmtCoords.forEach(function (p) { fmt = (fmt << 1) | mat[p[0]][p[1]]; });
    fmt ^= 0x5412;
    var ecBits = (fmt >> 13) & 3, maskId = (fmt >> 10) & 7;
    var ecName = ["M","L","H","Q"][ecBits];
    var res = [];
    for (var ry = 0; ry < size; ry++) res.push(new Uint8Array(size));
    function markRect(x, y, w, h) {
      for (var yy = y; yy < y + h; yy++) for (var xx = x; xx < x + w; xx++) if (yy >= 0 && yy < size && xx >= 0 && xx < size) res[yy][xx] = 1;
    }
    markRect(0, 0, 9, 9); markRect(size - 8, 0, 8, 9); markRect(0, size - 8, 9, 8);
    for (var ti = 0; ti < size; ti++) { res[6][ti] = 1; res[ti][6] = 1; }
    var aligns = { 2:[6,18],3:[6,22],4:[6,26],5:[6,30],6:[6,34],7:[6,22,38] }[ver] || [];
    aligns.forEach(function (ay) {
      aligns.forEach(function (ax) {
        if ((ax === 6 && ay === 6) || (ax === 6 && ay === aligns[aligns.length - 1]) || (ay === 6 && ax === aligns[aligns.length - 1])) return;
        markRect(ax - 2, ay - 2, 5, 5);
      });
    });
    function maskBit(m, r, c) {
      if (m === 0) return (r + c) % 2 === 0;
      if (m === 1) return r % 2 === 0;
      if (m === 2) return c % 3 === 0;
      if (m === 3) return (r + c) % 3 === 0;
      if (m === 4) return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      if (m === 5) return ((r * c) % 2 + (r * c) % 3) === 0;
      if (m === 6) return (((r * c) % 2 + (r * c) % 3) % 2) === 0;
      return (((r + c) % 2 + (r * c) % 3) % 2) === 0;
    }
    var bits = [], up = true;
    for (var col = size - 1; col > 0; col -= 2) {
      if (col === 6) col--;
      for (var step = 0; step < size; step++) {
        var r = up ? (size - 1 - step) : step;
        for (var dx = 0; dx < 2; dx++) {
          var c = col - dx;
          if (!res[r][c]) {
            var v = mat[r][c] ^ (maskBit(maskId, r, c) ? 1 : 0);
            bits.push(v);
          }
        }
      }
      up = !up;
    }
    var bp = 0;
    function readBits(n) {
      if (bp + n > bits.length) return -1;
      var v = 0; for (var i = 0; i < n; i++) v = (v << 1) | bits[bp++]; return v;
    }
    var ALNUM = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:", decoded = "", modeLog = [];
    while (bp + 4 <= bits.length) {
      var md = readBits(4);
      if (md === 0 || md < 0) break;
      if (md === 4) {
        var cnt = readBits(8); if (cnt < 0) break;
        var bytes = [];
        for (var bi = 0; bi < cnt; bi++) { var bv = readBits(8); if (bv < 0) break; bytes.push(bv); }
        decoded += toS(new Uint8Array(bytes));
        modeLog.push("Byte(" + cnt + ")");
      } else if (md === 2) {
        var ac = readBits(9); if (ac < 0) break;
        var left = ac;
        while (left >= 2) { var pair = readBits(11); if (pair < 0) break; decoded += ALNUM[Math.floor(pair / 45)] + ALNUM[pair % 45]; left -= 2; }
        if (left === 1) { var one = readBits(6); if (one >= 0) decoded += ALNUM[one]; }
        modeLog.push("Alnum(" + ac + ")");
      } else if (md === 1) {
        var nc = readBits(10); if (nc < 0) break;
        var rem = nc;
        while (rem >= 3) { var g3 = readBits(10); if (g3 < 0) break; decoded += ("000" + g3).slice(-3); rem -= 3; }
        if (rem === 2) { var g2 = readBits(7); if (g2 >= 0) decoded += ("00" + g2).slice(-2); }
        else if (rem === 1) { var g1 = readBits(4); if (g1 >= 0) decoded += String(g1); }
        modeLog.push("Numeric(" + nc + ")");
      } else {
        modeLog.push("Mode(0x" + md.toString(16) + " stopped)");
        break;
      }
    }
    return "QR Version " + ver + " (" + size + "x" + size + ") | EC=" + ecName + " | Mask=" + maskId + "\nSegments: " + (modeLog.join(", ") || "none") + "\n\nDECODED:\n" + decoded + "\n\n(Note: Reed-Solomon ECC not applied — requires clean uncorrupted grid.)";
  }

  /* ---------- 31 New Arsenal Tools (Features 51-52, 55-60, 68, 70-88, 93, 98-99) ---------- */
  var EXT2 = [
    /* E. RE / PWN+ */
    { id:"fmtstr", cat:"RE / PWN+", name:"Format String Payload Gen", desc:"Key: offset (e.g. 6). Input: addr=value (hex) for %hn write.", keyLabel:"Stack offset (default 6)", keyDef:"6", fn:function(s,k){
      var off=Math.max(1,parseInt(k,10)||6),raw=s.trim();
      var leak="%"+off+"$p.%"+(off+1)+"$p.%"+(off+2)+"$p.%"+(off+3)+"$p.%"+(off+4)+"$p.%"+(off+5)+"$p";
      var probes=[];for(var i=off;i<off+12;i++)probes.push("%"+i+"$p");
      var lines=["LEAK PROBE (6 args) : "+leak,"LEAK SWEEP (12 args): "+probes.join("."),"READ PTR AT OFFSET  : %"+off+"$s  (append packed addr on 64-bit)"];
      var m=raw.match(/^(0x[0-9a-f]+|\d+)\s*[:=]\s*(0x[0-9a-f]+|\d+)$/i);
      if(m){
        var addr=parseBI(m[1]),val=parseBI(m[2]),lo=Number(val&0xffffn),hi=Number((val>>16n)&0xffffn);
        var parts=[{a:addr,v:lo},{a:addr+2n,v:hi}].sort(function(x,y){return x.v-y.v;});
        var p1=parts[0].v,p2=parts[1].v-parts[0].v;
        var pay=(p1>0?"%"+p1+"c":"")+"%"+(off+2)+"$hn"+(p2>0?"%"+p2+"c":"")+"%"+(off+3)+"$hn";
        lines.push("","32-BIT %hn SHORT-WRITE TEMPLATE:",
          "  Target: 0x"+addr.toString(16)+" <- 0x"+val.toString(16),
          "  Format: "+pay,
          "  Pad to 8-byte boundary (e.g. adjust off+2/off+3), then append p32(0x"+parts[0].a.toString(16)+") + p32(0x"+parts[1].a.toString(16)+")",
          "  pwntools one-liner: fmtstr_payload("+off+", {0x"+addr.toString(16)+": 0x"+val.toString(16)+"})");
      }
      return lines.join("\n");
    }},
    { id:"pack64", cat:"RE / PWN+", name:"p64 / p32 / u64 / u32 Packer", desc:"Auto-detects number->pack or bytes/hex->unpack (BigInt).", fn:function(s){
      var raw=s.trim();
      if(/^(0x[0-9a-f]+|\d+)$/i.test(raw)&&raw.indexOf("\\x")<0){
        var v=parseBI(raw);
        function pk(bits,le){
          var n=bits/8,arr=[];
          for(var i=0;i<n;i++)arr.push(Number((v>>BigInt(i*8))&255n));
          if(!le)arr.reverse();
          return arr.map(function(x){return"\\x"+("0"+x.toString(16)).slice(-2);}).join("");
        }
        return["Value : "+v+" (0x"+v.toString(16)+")",
          "p32 LE: b\""+pk(32,true)+"\"","p32 BE: b\""+pk(32,false)+"\"",
          "p64 LE: b\""+pk(64,true)+"\"","p64 BE: b\""+pk(64,false)+"\""].join("\n");
      }
      var b=raw.indexOf("\\x")>=0||/^[0-9a-fA-F\s:]+$/.test(raw)?hex2b(raw):toB(raw);
      function unpk(le){
        var x=0n;
        if(le){for(var i=b.length-1;i>=0;i--)x=(x<<8n)|BigInt(b[i]);}
        else{for(var j=0;j<b.length;j++)x=(x<<8n)|BigInt(b[j]);}
        return"0x"+x.toString(16)+" ("+x.toString()+")";
      }
      return["Bytes ("+b.length+"): "+b2hex(b," "),
        "u"+(b.length*8)+" LE: "+unpk(true),"u"+(b.length*8)+" BE: "+unpk(false)].join("\n");
    }},
    { id:"ieee754", cat:"RE / PWN+", name:"IEEE-754 Float/Double Hex", desc:"Input float (e.g. 3.14) OR hex (0x4048f5c3 / 8 bytes).", fn:function(s){
      var raw=s.trim();
      if(/^0x[0-9a-f]+$/i.test(raw)||(/^[0-9a-f\s:]+$/i.test(raw)&&raw.replace(/[\s:]/g,"").length===8||raw.replace(/[\s:]/g,"").length===16)){
        var b=hex2b(raw),dv=new DataView(b.buffer,b.byteOffset,b.byteLength);
        if(b.length===4)return"Float32 BE: "+dv.getFloat32(0,false)+"\nFloat32 LE: "+dv.getFloat32(0,true);
        if(b.length===8)return"Float64 BE: "+dv.getFloat64(0,false)+"\nFloat64 LE: "+dv.getFloat64(0,true);
      }
      var num=Number(raw);if(Number.isNaN(num)&&raw.toLowerCase()!=="nan")throw new Error("Enter decimal float or 4/8-byte hex.");
      var b4=new ArrayBuffer(4),d4=new DataView(b4);d4.setFloat32(0,num,false);
      var b8=new ArrayBuffer(8),d8=new DataView(b8);d8.setFloat64(0,num,false);
      var u4=new Uint8Array(b4),u8=new Uint8Array(b8),bits=d4.getUint32(0,false).toString(2).padStart(32,"0");
      return["FLOAT32 BE : 0x"+b2hex(u4),"FLOAT32 LE : "+b2hex(u4.slice().reverse()," "),
        "BITS (f32) : "+bits[0]+" | "+bits.slice(1,9)+" | "+bits.slice(9),
        "FLOAT64 BE : 0x"+b2hex(u8),"FLOAT64 LE : "+b2hex(u8.slice().reverse()," ")].join("\n");
    }},
    { id:"twos", cat:"RE / PWN+", name:"Two's Complement Inspector", desc:"8 / 16 / 32 / 64-bit signed & unsigned wraparound.", fn:function(s){
      var v=parseBI(s),lines=["Input: "+v+" (0x"+(v<0n?"-":"")+((v<0n?-v:v).toString(16))+")",""];
      [8,16,32,64].forEach(function(w){
        var mod=1n<<BigInt(w),u=((v%mod)+mod)%mod,half=1n<<BigInt(w-1),sg=u>=half?u-mod:u;
        lines.push((" "+w).slice(-2)+"-bit | u= "+u+" | s= "+sg+" | 0x"+u.toString(16).padStart(w/4,"0"));
      });
      return lines.join("\n");
    }},
    { id:"syscall64", cat:"RE / PWN+", name:"Linux x86-64 Syscall Table", desc:"Search by number or name (e.g. execve, 257, memfd).", fn:function(s){
      var q=s.trim().toLowerCase();
      var rows=SYSCALLS_X64.filter(function(r){return!q||String(r[0])===q||r[1].indexOf(q)>=0||r[2].indexOf(q)>=0;});
      return"ABI: rax=nr | rdi, rsi, rdx, r10, r8, r9 | ret=rax\n\n"+(rows.length?rows.map(function(r){
        return("   "+r[0]).slice(-3)+" (0x"+r[0].toString(16).padStart(3,"0")+")  "+r[1].padEnd(16)+"  ("+r[2]+")";
      }).join("\n"):"No match.");
    }},
    { id:"asciitbl", cat:"RE / PWN+", name:"ASCII Control/Escape Table", desc:"Full 0x00..0x7F reference (filter optional).", fn:function(s){
      var q=s.trim().toLowerCase(),out=[];
      for(var i=0;i<128;i++){
        var hx="0x"+("0"+i.toString(16)).slice(-2),nm=i<32?ASCII_NAMES[i]:(i===127?"DEL":String.fromCharCode(i));
        var row=String(i).padStart(3," ")+"  "+hx+"  "+nm;
        if(!q||row.toLowerCase().indexOf(q)>=0)out.push(row);
      }
      return out.join("\n");
    }},
    { id:"shcode", cat:"RE / PWN+", name:"Shellcode Byte Formatter", desc:"Accepts \\x90, 90 90, 0x90, flags null/badchars.", fn:function(s){
      var b=hex2b(s),bad=[];
      b.forEach(function(x,i){if(x===0||x===10||x===13||x===32)bad.push("0x"+("0"+x.toString(16)).slice(-2)+"@"+i);});
      var xStr=Array.from(b,function(x){return"\\x"+("0"+x.toString(16)).slice(-2);}).join("");
      var cArr=Array.from(b,function(x){return"0x"+("0"+x.toString(16)).slice(-2);}).join(", ");
      return["LENGTH  : "+b.length+" bytes",
        "BADCHAR : "+(bad.length?bad.join(", "):"NONE (no 0x00/0x0a/0x0d/0x20)"),
        "RAW HEX : "+b2hex(b),
        "\\x STR  : "+xStr,
        "PYTHON  : sc = b\""+xStr+"\"",
        "C ARRAY : unsigned char sc[] = { "+cArr+" };"].join("\n");
    }},
    { id:"stackalign", cat:"RE / PWN+", name:"x86-64 Stack Alignment Calc", desc:"Input rsp hex (optional ,delta bytes e.g. 0x7fffde38, -8).", fn:function(s){
      var p=s.trim().split(","),rsp=parseBI(p[0]),delta=p[1]?parseBI(p[1]):0n,fin=rsp+delta,rem=((fin%16n)+16n)%16n;
      return["Initial rsp : 0x"+rsp.toString(16),
        "Delta       : "+delta+" bytes",
        "Result rsp  : 0x"+fin.toString(16),
        "rsp % 16    : "+rem,
        "Status      : "+(rem===0n?"ALIGNED (16-byte OK for movaps / system())":"MISALIGNED! Add 1 extra 'ret' gadget (8 bytes) before call/system().")].join("\n");
    }},

    /* F. FORENSICS+ */
    { id:"snowvis", cat:"FORENSICS+", name:"Whitespace / Snow Visualizer", desc:"Reveal hidden spaces/tabs/CRLF + decode tab/space bits.", fn:function(s){
      var vis=s.replace(/ /g,"\u00b7").replace(/\t/g,"\u2192").replace(/\r/g,"\u240d").replace(/\n/g,"\u240a\n").replace(/\u00a0/g,"\u237d");
      var bits="";
      s.split(/\r?\n/).forEach(function(ln){var m=ln.match(/[ \t]+$/);if(m)bits+=m[0].replace(/ /g,"0").replace(/\t/g,"1");});
      function db(bs){var a=[];for(var i=0;i+8<=bs.length;i+=8)a.push(parseInt(bs.slice(i,i+8),2));return a.length?toS(new Uint8Array(a)):"(none)";}
      var inv=bits.replace(/0/g,"x").replace(/1/g,"0").replace(/x/g,"1");
      return["TRAILING BITS ("+bits.length+"): "+bits.slice(0,128)+(bits.length>128?"...":""),
        "DEC (sp=0,tab=1): "+db(bits),"DEC (inverted)  : "+db(inv),"","VISIBLE:\n"+vis].join("\n");
    }},
    { id:"qrgrid", cat:"FORENSICS+", name:"ASCII-Art QR Grid Decoder", desc:"Paste block QR (#/space, double-width, or half-block).", fn:decodeAsciiQR },
    { id:"txtdiff", cat:"FORENSICS+", name:"Log Timeline Sort / Text Diff", desc:"Use '===' line between A and B to diff; else sorts logs by timestamp.", fn:function(s){
      if(s.indexOf("\n===\n")>=0){
        var sp=s.split("\n===\n"),a=sp[0].split(/\r?\n/),b=sp.slice(1).join("\n===\n").split(/\r?\n/);
        var n=Math.max(a.length,b.length),out=[];
        for(var i=0;i<n;i++){
          if(a[i]===b[i])out.push("  "+(a[i]||""));
          else{if(a[i]!==undefined)out.push("- "+a[i]);if(b[i]!==undefined)out.push("+ "+b[i]);}
        }
        return out.join("\n");
      }
      var lines=s.split(/\r?\n/).filter(Boolean);
      function ts(ln){
        var m=ln.match(/\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:\.\d+)?Z?/);if(m)return Date.parse(m[0].replace(" ","T"));
        var u=ln.match(/\b(1[5-9]\d{8})\b/);if(u)return Number(u[1])*1000;
        var a=ln.match(/\d{2}\/[A-Za-z]{3}\/\d{4}:\d{2}:\d{2}:\d{2}/);if(a)return Date.parse(a[0].replace(":"," "));
        return Infinity;
      }
      lines.sort(function(x,y){var tx=ts(x),ty=ts(y);return tx===ty?(x<y?-1:1):tx-ty;});
      return lines.join("\n");
    }},
    { id:"hexdiff", cat:"FORENSICS+", name:"Hex Blob Diff Viewer", desc:"Paste two hex dumps separated by a '===' line.", fn:function(s){
      var sp=s.split(/\r?\n===\r?\n/);if(sp.length<2)throw new Error("Separate Hex A and Hex B with a line containing '==='.");
      var a=hex2b(sp[0]),b=hex2b(sp[1]),len=Math.max(a.length,b.length),diffs=[];
      for(var i=0;i<len;i++){
        var va=a[i],vb=b[i];
        if(va!==vb){
          var sa=va==null?"--":("0"+va.toString(16)).slice(-2),sb=vb==null?"--":("0"+vb.toString(16)).slice(-2);
          var xr=(va!=null&&vb!=null)?("0"+(va^vb).toString(16)).slice(-2):"--";
          diffs.push("0x"+i.toString(16).padStart(6,"0")+"  A="+sa+"  B="+sb+"  XOR="+xr);
        }
      }
      return"Len A="+a.length+"  Len B="+b.length+"  Diff bytes="+diffs.length+"\n\n"+(diffs.slice(0,250).join("\n")||"Identical!")+(diffs.length>250?"\n... ("+(diffs.length-250)+" more)":"");
    }},

    /* G. OSINT+ */
    { id:"gdork", cat:"OSINT+", name:"Google Dork Builder", desc:"Input domain. Key: extra keyword (optional).", keyLabel:"Extra keyword (optional)", keyDef:"", fn:function(s,k){
      var d=s.trim()||"example.com",kw=(k||"").trim(),x=kw?(" "+kw):"";
      return["site:"+d+x+" intitle:\"index of\"","site:"+d+x+" ext:env OR ext:sql OR ext:bak OR ext:log",
        "site:"+d+x+" ext:pdf OR ext:docx OR ext:xlsx","site:"+d+x+" inurl:admin OR inurl:login OR inurl:dashboard",
        "site:"+d+x+" inurl:\".git\" OR inurl:\"backup\"","site:"+d+x+" intext:\"password\" OR intext:\"secret\" OR intext:\"api_key\"",
        "site:github.com \""+d+"\""+x,"site:pastebin.com \""+d+"\""+x].join("\n");
    }},
    { id:"shodan", cat:"OSINT+", name:"Shodan Query Builder", desc:"Input org/domain/IP. Key: port/country (e.g. 22,PK).", keyLabel:"Optional port,CC", keyDef:"", fn:function(s,k){
      var t=s.trim()||"example.com",p=(k||"").split(","),port=p[0]&&p[0].trim(),cc=p[1]&&p[1].trim();
      var extra=(port?(" port:"+port):"")+(cc?(" country:"+cc.toUpperCase()):"");
      return["hostname:"+t+extra,"ssl.cert.subject.cn:\""+t+"\""+extra,"org:\""+t+"\""+extra,
        "http.title:\""+t+"\""+extra,"hostname:"+t+" http.status:200","hostname:"+t+" \"default password\" OR \"index of\"",
        "hostname:"+t+" product:Apache,nginx,OpenSSH"].join("\n");
    }},
    { id:"ipv6", cat:"OSINT+", name:"IPv6 Expander / Compressor", desc:"Canonical RFC 5952 compression + 39-char expansion.", fn:function(s){
      var raw=s.trim().split("/")[0].replace(/^\[|\]$/g,"");
      if(raw.indexOf("::")>=0){
        if(raw.split("::").length>2)throw new Error("Invalid IPv6 (multiple ::).");
        var halves=raw.split("::"),l=halves[0]?halves[0].split(":"):[],r=halves[1]?halves[1].split(":"):[];
        var miss=8-l.length-r.length;if(miss<1)throw new Error("Invalid IPv6 length.");
        raw=l.concat(new Array(miss).fill("0"),r).join(":");
      }
      var segs=raw.split(":");if(segs.length!==8)throw new Error("Expected 8 hextets.");
      var full=segs.map(function(h){if(!/^[0-9a-fA-F]{1,4}$/.test(h))throw new Error("Bad hextet: "+h);return h.toLowerCase().padStart(4,"0");});
      var stripped=full.map(function(h){return h.replace(/^0+/,"")||"0";});
      var bestS=-1,bestL=0,curS=-1,curL=0;
      for(var i=0;i<8;i++){
        if(stripped[i]==="0"){if(curS<0){curS=i;curL=1;}else curL++;if(curL>bestL){bestL=curL;bestS=curS;}}
        else{curS=-1;curL=0;}
      }
      var comp=bestL>1?(stripped.slice(0,bestS).join(":")+"::"+stripped.slice(bestS+bestL).join(":")):stripped.join(":");
      return"EXPANDED   : "+full.join(":")+"\nRFC 5952   : "+comp;
    }},
    { id:"ports", cat:"OSINT+", name:"Top 150 CTF Ports Lookup", desc:"Search by port number, service, or keyword.", fn:function(s){
      var q=s.trim().toLowerCase();
      var hits=PORTS_DB.filter(function(r){return!q||String(r[0])===q||r[1].toLowerCase().indexOf(q)>=0||r[2].toLowerCase().indexOf(q)>=0||r[3].toLowerCase().indexOf(q)>=0;});
      return"Matches: "+hits.length+" / "+PORTS_DB.length+"\n\n"+hits.map(function(r){
        return String(r[0]).padStart(5," ")+"  "+r[1].padEnd(7)+"  "+r[2].padEnd(16)+"  "+r[3];
      }).join("\n");
    }},
    { id:"httpdns", cat:"OSINT+", name:"HTTP Status & DNS Reference", desc:"Filter by code (e.g. 403, 302) or record (TXT, AXFR).", fn:function(s){
      var rows=["100 Continue","101 Switching Protocols (WebSockets)","200 OK","201 Created","204 No Content","206 Partial Content (Range reads)",
        "301 Moved Permanently","302 Found (check Location header!)","304 Not Modified","307 Temp Redirect (keeps method)","308 Permanent Redirect",
        "400 Bad Request","401 Unauthorized (Auth header/Basic)","403 Forbidden (bypass headers/paths)","404 Not Found","405 Method Not Allowed (try PUT/POST/OPTIONS)",
        "418 I'm a teapot","429 Too Many Requests","500 Internal Server Error","502 Bad Gateway","503 Service Unavailable",
        "--- DNS RECORDS ---","A : IPv4 address","AAAA : IPv6 address","CNAME : Alias (check subdomain takeover)","MX : Mail servers",
        "NS : Authoritative nameservers","TXT : SPF/DMARC/verification/hidden CTF flags!","PTR : Reverse IP->domain","SOA : Zone metadata",
        "SRV : Service locator (_ldap._tcp)","CAA : Allowed CAs","AXFR : Zone transfer request (dig axfr @ns domain)"];
      var q=s.trim().toLowerCase();
      return(q?rows.filter(function(r){return r.toLowerCase().indexOf(q)>=0;}):rows).join("\n");
    }},
    { id:"uamime", cat:"OSINT+", name:"User-Agent & MIME Lookup", desc:"Paste a User-Agent string OR file ext/MIME (e.g. .pdf).", fn:function(s){
      var t=s.trim(),tl=t.toLowerCase();
      var mime={".html":"text/html",".js":"application/javascript",".json":"application/json",".xml":"application/xml",".txt":"text/plain",".pdf":"application/pdf",
        ".png":"image/png",".jpg":"image/jpeg",".gif":"image/gif",".svg":"image/svg+xml (XSS risk!)",".webp":"image/webp",".zip":"application/zip",".gz":"application/gzip",
        ".tar":"application/x-tar",".wav":"audio/wav",".mp3":"audio/mpeg",".mp4":"video/mp4",".wasm":"application/wasm",".php":"application/x-httpd-php",".exe":"application/vnd.microsoft.portable-executable",".elf":"application/x-elf"};
      if(tl[0]==="."&&mime[tl])return tl+" -> "+mime[tl];
      if(/^[a-z]+\/[a-z0-9.+-]+$/i.test(tl)){
        var hit=Object.keys(mime).filter(function(k){return mime[k].toLowerCase().indexOf(tl)>=0;});
        return hit.length?hit.map(function(k){return k+" -> "+mime[k];}).join("\n"):"Unknown MIME in quick map.";
      }
      var flags=[];
      if(/curl|wget|python-requests|sqlmap|nikto|ffuf|gobuster|nmap/i.test(t))flags.push("Automated tool / scanner UA");
      if(/windows/i.test(t))flags.push("OS: Windows");else if(/android/i.test(t))flags.push("OS: Android");else if(/iphone|ipad/i.test(t))flags.push("OS: iOS");else if(/linux/i.test(t))flags.push("OS: Linux");else if(/mac os/i.test(t))flags.push("OS: macOS");
      if(/edg\//i.test(t))flags.push("Browser: Edge");else if(/brave/i.test(t))flags.push("Browser: Brave");else if(/chrome\//i.test(t))flags.push("Browser: Chrome/Chromium");else if(/firefox\//i.test(t))flags.push("Browser: Firefox");else if(/safari\//i.test(t))flags.push("Browser: Safari");
      if(/bot|spider|crawl/i.test(t))flags.push("Crawler/Bot");
      return"USER-AGENT ANALYSIS:\n"+(flags.length?flags.map(function(f){return"- "+f;}).join("\n"):"- Custom / unrecognized UA");
    }},
    { id:"reconlinks", cat:"OSINT+", name:"Recon Link Matrix Generator", desc:"Enter a domain to build offline passive recon URLs.", fn:function(s){
      var d=s.trim().replace(/^https?:\/\//i,"").split("/")[0]||"example.com",e=encodeURIComponent(d);
      return["crt.sh (CT logs) : https://crt.sh/?q=%25."+e,
        "Wayback Machine  : https://web.archive.org/web/*/"+e+"/*",
        "Wayback CDX API  : https://web.archive.org/cdx/search/cdx?url=*."+e+"/*&output=text&fl=original&collapse=urlkey",
        "Shodan           : https://www.shodan.io/search?query=hostname%3A"+e,
        "Censys           : https://search.censys.io/search?resource=hosts&q="+e,
        "urlscan.io       : https://urlscan.io/search/#domain%3A"+e,
        "VirusTotal       : https://www.virustotal.com/gui/domain/"+e,
        "SecurityTrails   : https://securitytrails.com/domain/"+e+"/dns",
        "DNSDumpster      : https://dnsdumpster.com/",
        "GitHub Code      : https://github.com/search?q=%22"+e+"%22&type=code"].join("\n");
    }},
    { id:"userperm", cat:"OSINT+", name:"Username / Email Permutator", desc:"Input: First Last. Key: domain (e.g. company.com).", keyLabel:"Optional email domain", keyDef:"", fn:function(s,k){
      var p=s.trim().toLowerCase().replace(/[^a-z0-9\s]/g,"").split(/\s+/).filter(Boolean);if(!p.length)throw new Error("Enter at least a name.");
      var f=p[0],l=p[1]||"",fi=f[0],li=l?l[0]:"";
      var bases=l?[f,l,f+l,f+"."+l,f+"_"+l,f+"-"+l,fi+l,fi+"."+l,f+li,l+f,l+"."+f,l+fi,f+"."+l+"1",f+"_"+l+"_sec",f+"2026"]:[f,f+"1",f+"_",f+"123",f+"2026","_"+f+"_"];
      var dom=(k||"").trim().replace(/^@/,"");
      return dom?bases.map(function(b){return b+"@"+dom;}).join("\n"):bases.join("\n");
    }},

    /* H. ESOTERIC */
    { id:"brainfuck", cat:"ESOTERIC", name:"Brainfuck Interpreter", desc:"Safe 200k-step runner. Key = optional stdin.", keyLabel:"Stdin (optional)", keyDef:"", fn:function(s,k){
      var r=runBF(s,k||"",200000);
      return"OUTPUT:\n"+r.text+"\n\n[steps="+r.steps+(r.capped?" CAPPED":"")+" | tape: "+r.tape+"]";
    }},
    { id:"ook", cat:"ESOTERIC", name:"Ook! / Short Ook! Runner", desc:"Translates Ook. Ook? / . ? pairs to BF and runs.", keyLabel:"Stdin (optional)", keyDef:"", fn:function(s,k){
      var toks=s.match(/Ook[\.\?!]/gi);
      if(!toks)toks=(s.match(/[\.\?!]/g)||[]).map(function(c){return"Ook"+c;});
      var map={".?":">","?.":"<","..":"+","!!":"-","!.":".",".?":">",".!" :",","!?":"[","?!":"]"};
      var bf="";
      for(var i=0;i+1<toks.length;i+=2){var pair=toks[i].slice(-1)+toks[i+1].slice(-1);if(map[pair])bf+=map[pair];}
      var r=runBF(bf,k||"",200000);
      return"OUTPUT:\n"+r.text+"\n\nTRANSLATED BF:\n"+bf+"\n\n[steps="+r.steps+"]";
    }},
    { id:"jsfuck", cat:"ESOTERIC", name:"JSFuck / JJEncode Inspector", desc:"Static-only inspection (NEVER calls eval).", fn:function(s){
      var flags=[];
      if(/^[\[\]\(\)!+]+$/.test(s.replace(/\s+/g,""))&&s.length>10)flags.push("JSFuck alphabet detected ([ ] ( ) ! + only)");
      if(/\$=~\[/.test(s)||/\$\.\$/.test(s))flags.push("JJEncode pattern detected");
      if(/\uFF9F\u03C9\uFF9F/.test(s))flags.push("AAEncode (kaomoji JS) pattern detected");
      if(/eval\s*\(\s*function\s*\(\s*p\s*,\s*a\s*,\s*c\s*,\s*k/i.test(s))flags.push("Dean Edwards Packer (p,a,c,k,e,d) detected");
      if(/atob\s*\(/i.test(s))flags.push("Contains atob() Base64 decode call");
      if(/String\.fromCharCode/i.test(s))flags.push("Contains String.fromCharCode()");
      var hx=(s.match(/\\x[0-9a-fA-F]{2}/g)||[]).map(function(x){return String.fromCharCode(parseInt(x.slice(2),16));}).join("");
      var un=(s.match(/\\u[0-9a-fA-F]{4}/g)||[]).map(function(x){return String.fromCharCode(parseInt(x.slice(2),16));}).join("");
      var b64=(s.match(/["']([A-Za-z0-9+/=]{16,})["']/g)||[]).slice(0,5);
      return["STATIC FLAGS:\n"+(flags.length?flags.map(function(f){return"- "+f;}).join("\n"):"- No obvious JS obfuscator header"),
        hx?("\nDecoded \\x escapes:\n"+hx):"",
        un?("\nDecoded \\u escapes:\n"+un):"",
        b64.length?("\nLong quoted literals:\n"+b64.join("\n")):""].join("\n").trim();
    }},
    { id:"wsdis", cat:"ESOTERIC", name:"Whitespace Disassembler", desc:"Static S/T/L stack instruction listing (no exec).", fn:function(s){
      var w=s.replace(/[^ \t\n]/g,"").replace(/ /g,"S").replace(/\t/g,"T").replace(/\n/g,"L");
      if(!w.length)throw new Error("No Space/Tab/LF Whitespace instructions found.");
      var i=0,out=[];
      function num(){var sg=w[i++]==="T"?-1:1,b="";while(i<w.length&&w[i]!=="L"){b+=(w[i++]==="T"?"1":"0");}i++;return b?sg*parseInt(b,2):0;}
      function lbl(){var b="";while(i<w.length&&w[i]!=="L")b+=w[i++];i++;return b;}
      while(i<w.length&&out.length<400){
        if(w[i]==="S"){i++;if(w[i]==="S"){i++;out.push("PUSH "+num());}else if(w.slice(i,i+2)==="LS"){i+=2;out.push("DUP");}else if(w.slice(i,i+2)==="LT"){i+=2;out.push("SWAP");}else if(w.slice(i,i+2)==="LL"){i+=2;out.push("DROP");}else{i++;out.push("STACK?");}}
        else if(w.slice(i,i+2)==="TS"){i+=2;var op=w.slice(i,i+2);i+=2;out.push(({SS:"ADD",ST:"SUB",SL:"MUL",TS:"DIV",TT:"MOD"})[op]||"ARITH?");}
        else if(w.slice(i,i+2)==="TT"){i+=2;out.push(w[i++]==="S"?"STORE":"RETRIEVE");}
        else if(w.slice(i,i+2)==="TL"){i+=2;var io=w.slice(i,i+2);i+=2;out.push(({SS:"OUT_CHAR",ST:"OUT_NUM",TS:"IN_CHAR",TT:"IN_NUM"})[io]||"IO?");}
        else if(w[i]==="L"){i++;var fc=w.slice(i,i+2);i+=2;if(fc==="SS")out.push("LABEL "+lbl());else if(fc==="ST")out.push("CALL "+lbl());else if(fc==="SL")out.push("JMP "+lbl());else if(fc==="TS")out.push("JZ "+lbl());else if(fc==="TT")out.push("JN "+lbl());else if(fc==="TL")out.push("RET");else if(fc==="LL")out.push("EXIT");else out.push("FLOW?");}
        else break;
      }
      return"Tokens: "+w.length+"\n\n"+out.join("\n");
    }},
    { id:"deadfish", cat:"ESOTERIC", name:"Deadfish Interpreter", desc:"Classic i/d/s/o esoteric runner (wraps at -1/256).", fn:function(s){
      var acc=0,nums=[],chars=[];
      for(var i=0;i<s.length;i++){
        var c=s[i];if(c==="i")acc++;else if(c==="d")acc--;else if(c==="s")acc*=acc;else if(c==="o"){nums.push(acc);chars.push(acc>=0&&acc<128?String.fromCharCode(acc):"?");}
        if(acc===-1||acc===256)acc=0;
      }
      return"NUMERIC : "+nums.join(" ")+"\nASCII   : "+chars.join("")+"\nFINAL   : "+acc;
    }},
    { id:"unicode", cat:"ESOTERIC", name:"Unicode / Emoji Inspector", desc:"Shows U+XXXX, UTF-8 bytes, decimal, and flags.", fn:function(s){
      var out=[];
      Array.from(s).slice(0,200).forEach(function(ch){
        var cp=ch.codePointAt(0),u="U+"+cp.toString(16).toUpperCase().padStart(4,"0"),b=b2hex(toB(ch)," ");
        var fl=cp>127?(cp>=0x200B&&cp<=0x206F||cp===0xFEFF?"[INVISIBLE!]":"[non-ASCII]"):"";
        out.push((cp<32||fl==="[INVISIBLE!]"?"[ ]":ch)+"  "+u+"  dec="+cp+"  utf8=["+b+"] "+fl);
      });
      return out.join("\n");
    }},
    { id:"homoglyph", cat:"ESOTERIC", name:"Homoglyph / Confusable Check", desc:"Detects Cyrillic/Greek lookalikes hiding in flags.", fn:function(s){
      var hits=[],norm="";
      Array.from(s).forEach(function(ch,i){
        if(HOMO[ch]){hits.push("pos "+i+": '"+ch+"' (U+"+ch.codePointAt(0).toString(16).toUpperCase()+") -> looks like '"+HOMO[ch]+"'");norm+=HOMO[ch];}
        else if(ch.codePointAt(0)>127){hits.push("pos "+i+": non-ASCII '"+ch+"' (U+"+ch.codePointAt(0).toString(16).toUpperCase()+")");norm+=ch;}
        else norm+=ch;
      });
      return"CONFUSABLES FOUND: "+hits.length+"\n"+(hits.length?hits.join("\n"):"Clean ASCII (no homoglyphs spotted).")+"\n\nNORMALIZED:\n"+norm;
    }},
    { id:"bitswap", cat:"ESOTERIC", name:"Nibble-Swap & Bit-Reverse", desc:"Auto-detects hex or UTF-8 text (key: text|hex).", keyLabel:"Force mode (blank=auto, text, hex)", keyDef:"", fn:function(s,k){
      var m=(k||"").trim().toLowerCase();
      var b=(m==="hex"||(!m&&/^[0-9a-fA-F\s:]+$/.test(s.trim())&&s.replace(/[\s:]/g,"").length%2===0))?hex2b(s):toB(s);
      var nib=b.map(function(x){return((x&15)<<4)|(x>>>4);});
      var rev=b.map(function(x){var r=0;for(var i=0;i<8;i++)r=(r<<1)|((x>>>i)&1);return r;});
      var end=b.slice().reverse();
      return["NIBBLE SWAP : "+b2hex(nib," ")+"\n  ASCII     : "+toS(nib),
        "BIT REVERSE : "+b2hex(rev," ")+"\n  ASCII     : "+toS(rev),
        "BYTE REVERSE: "+b2hex(end," ")+"\n  ASCII     : "+toS(end)].join("\n\n");
    }},

    /* I. WORKSPACE TOOLS */
    { id:"autodetect", cat:"WORKSPACE", name:"Smart Input Auto-Detect", desc:"Identifies JWT, hashes, encodings, pointers, code.", fn:function(s){
      var hits=detectInput(s);
      return hits.length?hits.map(function(h){return"- "+h.label+" (try Arsenal search: \""+h.q+"\")";}).join("\n"):"No specific format matched.";
    }},
    { id:"wordlist", cat:"WORKSPACE", name:"Mini Wordlist Mutator", desc:"Base words (one/line) -> case, leet, year/sym suffixes.", fn:function(s){
      var words=s.split(/\r?\n/).map(function(w){return w.trim();}).filter(Boolean),set={};
      var suf=["","1","123","1234","!","@","2024","2025","2026","2027","_01","_ctf"];
      var lm={a:"4",e:"3",i:"1",o:"0",s:"5",t:"7"};
      function add(x){if(x&&Object.keys(set).length<2000)set[x]=1;}
      words.forEach(function(w){
        var lo=w.toLowerCase(),ti=lo[0].toUpperCase()+lo.slice(1),up=lo.toUpperCase();
        var lt=lo.replace(/[aeiost]/g,function(c){return lm[c];});
        suf.forEach(function(sf){add(lo+sf);add(ti+sf);add(lt+sf);});
        add(up);add(lo+"!");add(ti+"@2026");
      });
      return Object.keys(set).join("\n");
    }},
    { id:"writeupmd", cat:"WORKSPACE", name:"Writeup Markdown Builder", desc:"Input: Challenge Name | Category | Points | Flag | Notes", fn:function(s){
      var p=s.split("|").map(function(x){return x.trim();});
      var nm=p[0]||"Challenge Name",cat=p[1]||"Misc",pts=p[2]||"100",fl=p[3]||"flag{...}",nt=p[4]||"Describe recon, vulnerability, and solve steps here.";
      return["# "+nm,"","- **Category:** "+cat,"- **Points:** "+pts,"- **Date:** "+new Date().toISOString().slice(0,10),"","## Summary","",nt,"","## Solve Steps","","```bash","# Add commands or solver snippet here","```","","## Flag","","```text",fl,"```"].join("\n");
    }}
  ];

  window.BS_ARSENAL_EXT = (window.BS_ARSENAL_EXT || []).concat(EXT2);

  /* ---------- LAB & WORKSPACE UI + CTRL+K PALETTE ---------- */
  var KEY_RECIPES = "bs_v5_recipes";
  var KEY_FLAGS   = "bs_v5_flags";
  var KEY_FAVS    = "bs_v5_favs";
  var KEY_HIST    = "bs_v5_hist";
  var KEY_CD      = "bs_v5_countdown";

  function allTools() {
    var base = Array.isArray(window.BS_ARSENAL_TOOLS) ? window.BS_ARSENAL_TOOLS : [];
    return base.length ? base : (window.BS_ARSENAL_EXT || []);
  }

  function jumpToArsenalTool(tool) {
    var mb = document.getElementById("bs-mode-bar");
    var ab = mb && mb.querySelector('[data-mode="arsenal"]');
    if (ab) ab.click();
    var srch = document.querySelector("#bs-mode-arsenal .bs-ar-search, .bs-ar-search");
    if (srch) {
      srch.value = tool.name;
      srch.dispatchEvent(new Event("input", { bubbles: true }));
    }
    setTimeout(function () {
      var cand = document.querySelector('[data-tool-id="' + tool.id + '"], [data-ar-id="' + tool.id + '"], [data-id="' + tool.id + '"]');
      if (cand) cand.click();
    }, 30);
  }

  function detectMagic(u) {
    function sw(arr) { for (var i = 0; i < arr.length; i++) if (u[i] !== arr[i]) return false; return true; }
    if (u.length >= 8 && sw([0x89,0x50,0x4E,0x47,0x0D,0x0A,0x1A,0x0A])) return { name:"PNG Image", ext:["png"] };
    if (u.length >= 3 && sw([0xFF,0xD8,0xFF])) return { name:"JPEG Image", ext:["jpg","jpeg"] };
    if (u.length >= 6 && (sw([0x47,0x49,0x46,0x38,0x39,0x61]) || sw([0x47,0x49,0x46,0x38,0x37,0x61]))) return { name:"GIF Image", ext:["gif"] };
    if (u.length >= 2 && sw([0x42,0x4D])) return { name:"BMP Image", ext:["bmp"] };
    if (u.length >= 4 && sw([0x25,0x50,0x44,0x46])) return { name:"PDF Document", ext:["pdf"] };
    if (u.length >= 4 && sw([0x50,0x4B,0x03,0x04])) return { name:"ZIP / Office / JAR", ext:["zip","docx","xlsx","pptx","jar","apk"] };
    if (u.length >= 6 && sw([0x37,0x7A,0xBC,0xAF,0x27,0x1C])) return { name:"7-Zip Archive", ext:["7z"] };
    if (u.length >= 6 && sw([0x52,0x61,0x72,0x21,0x1A,0x07])) return { name:"RAR Archive", ext:["rar"] };
    if (u.length >= 2 && sw([0x1F,0x8B])) return { name:"GZIP Archive", ext:["gz","tgz"] };
    if (u.length >= 3 && sw([0x42,0x5A,0x68])) return { name:"BZIP2 Archive", ext:["bz2"] };
    if (u.length >= 6 && sw([0xFD,0x37,0x7A,0x58,0x5A,0x00])) return { name:"XZ Archive", ext:["xz"] };
    if (u.length >= 4 && sw([0x7F,0x45,0x4C,0x46])) return { name:"ELF Binary", ext:["","elf","so","bin","out"] };
    if (u.length >= 2 && sw([0x4D,0x5A])) return { name:"PE / DOS Executable (MZ)", ext:["exe","dll","sys","scr"] };
    if (u.length >= 12 && sw([0x52,0x49,0x46,0x46]) && u[8]===0x57 && u[9]===0x41 && u[10]===0x56 && u[11]===0x45) return { name:"WAV Audio", ext:["wav"] };
    if (u.length >= 4 && sw([0x4F,0x67,0x67,0x53])) return { name:"OGG Media", ext:["ogg"] };
    if (u.length >= 16 && toS(u.slice(0,15)) === "SQLite format 3") return { name:"SQLite 3 DB", ext:["db","sqlite","sqlite3"] };
    if (u.length >= 4 && (sw([0xD4,0xC3,0xB2,0xA1]) || sw([0xA1,0xB2,0xC3,0xD4]))) return { name:"PCAP Capture", ext:["pcap"] };
    if (u.length >= 4 && sw([0x0A,0x0D,0x0D,0x0A])) return { name:"PCAPNG Capture", ext:["pcapng"] };
    if (u.length >= 4 && sw([0x00,0x61,0x73,0x6D])) return { name:"WebAssembly (WASM)", ext:["wasm"] };
    return { name:"Unknown / Raw Data", ext:null };
  }

  function calcEntropy(u) {
    var cnt = new Uint32Array(256);
    for (var i = 0; i < u.length; i++) cnt[u[i]]++;
    var h = 0;
    for (var b = 0; b < 256; b++) if (cnt[b]) { var p = cnt[b] / u.length; h -= p * Math.log2(p); }
    return h;
  }

  function parseELF(u) {
    if (u.length < 52 || u[0]!==0x7F || u[1]!==0x45 || u[2]!==0x4C || u[3]!==0x46) return "Not an ELF binary.";
    var cls = u[4] === 1 ? "ELF32" : (u[4] === 2 ? "ELF64" : "Unknown(" + u[4] + ")");
    var le = u[5] === 1;
    var dv = new DataView(u.buffer, u.byteOffset, u.byteLength);
    var eType = dv.getUint16(16, le), eMach = dv.getUint16(18, le);
    var types = { 0:"NONE",1:"REL",2:"EXEC (non-PIE)",3:"DYN (PIE/shared lib)",4:"CORE" };
    var mach = { 0:"NONE",3:"x86 (i386)",8:"MIPS",20:"PowerPC",21:"PowerPC64",22:"S390",40:"ARM (AArch32)",42:"SuperH",50:"IA-64",62:"AMD x86-64",183:"ARM64 (AArch64)",243:"RISC-V",247:"BPF",258:"LoongArch" };
    var entry = u[4] === 2 && u.length >= 64 ? "0x" + dv.getBigUint64(24, le).toString(16) : "0x" + dv.getUint32(24, le).toString(16);
    var phoff = u[4] === 2 && u.length >= 64 ? Number(dv.getBigUint64(32, le)) : dv.getUint32(28, le);
    var shoff = u[4] === 2 && u.length >= 64 ? Number(dv.getBigUint64(40, le)) : dv.getUint32(32, le);
    var phent = dv.getUint16(u[4]===2?54:42, le), phnum = dv.getUint16(u[4]===2?56:44, le);
    var shent = dv.getUint16(u[4]===2?58:46, le), shnum = dv.getUint16(u[4]===2?60:48, le);
    var nx = "unknown", relro = "No GNU_RELRO";
    for (var i = 0; i < phnum && phoff + (i+1)*phent <= u.length; i++) {
      var po = phoff + i * phent, pt = dv.getUint32(po, le);
      if (pt === 0x6474e551) { var pf = dv.getUint32(u[4]===2?po+4:po+24, le); nx = (pf & 1) ? "DISABLED (RWE stack!)" : "ENABLED (RW-)"; }
      if (pt === 0x6474e552) relro = "Present (Partial/Full)";
    }
    return [
      "=== ELF HEADER ===",
      "Class / Endian : " + cls + " / " + (le ? "Little Endian (LSB)" : "Big Endian (MSB)"),
      "Type           : " + (types[eType] || ("0x" + eType.toString(16))),
      "Architecture   : " + (mach[eMach] || ("0x" + eMach.toString(16))),
      "Entry Point    : " + entry,
      "Program Hdrs   : " + phnum + " @ 0x" + phoff.toString(16) + " (size " + phent + ")",
      "Section Hdrs   : " + shnum + " @ 0x" + shoff.toString(16) + " (size " + shent + ")",
      "GNU_STACK (NX) : " + nx,
      "GNU_RELRO      : " + relro
    ].join("\n");
  }

  function parsePE(u) {
    if (u.length < 64 || u[0]!==0x4D || u[1]!==0x5A) return "Not a PE/MZ executable.";
    var dv = new DataView(u.buffer, u.byteOffset, u.byteLength);
    var peOff = dv.getUint32(0x3C, true);
    if (peOff + 24 > u.length || u[peOff]!==0x50 || u[peOff+1]!==0x45 || u[peOff+2]!==0 || u[peOff+3]!==0) return "MZ stub found, but PE signature missing/invalid.";
    var co = peOff + 4, mach = dv.getUint16(co, true), nSec = dv.getUint16(co+2, true);
    var ts = dv.getUint32(co+4, true), optSz = dv.getUint16(co+16, true), chr = dv.getUint16(co+18, true);
    var machMap = { 0:"UNKNOWN",0x14c:"I386 (x86)",0x1c0:"ARM LE",0x1c4:"ARMNT (Thumb-2)",0x200:"IA64",0x5032:"RISCV32",0x5064:"RISCV64",0x6232:"LoongArch32",0x6264:"LoongArch64",0x8664:"AMD64 (x64)",0xaa64:"ARM64" };
    var oo = co + 20, magic = oo + 2 <= u.length ? dv.getUint16(oo, true) : 0;
    var subMap = { 0:"Unknown",1:"Native",2:"Windows GUI",3:"Windows CUI (Console)",5:"OS/2 CUI",7:"POSIX CUI",9:"Windows CE GUI",10:"EFI App",11:"EFI Boot Driver",12:"EFI Runtime Driver",13:"EFI ROM",14:"Xbox",16:"Boot App" };
    var sub = oo + 70 <= u.length ? dv.getUint16(oo + 68, true) : -1;
    var dllChr = oo + 72 <= u.length ? dv.getUint16(oo + 70, true) : 0;
    var ep = oo + 20 <= u.length ? dv.getUint32(oo + 16, true) : 0;
    var base = magic === 0x20b && oo + 32 <= u.length ? "0x" + dv.getBigUint64(oo + 24, true).toString(16) : (oo + 32 <= u.length ? "0x" + dv.getUint32(oo + 28, true).toString(16) : "?");
    var prot = [];
    if (dllChr & 0x0040) prot.push("ASLR/DYNAMIC_BASE");
    if (dllChr & 0x0100) prot.push("DEP/NX_COMPAT");
    if (dllChr & 0x4000) prot.push("CFG");
    var out = [
      "=== PE HEADER ===",
      "e_lfanew     : 0x" + peOff.toString(16),
      "Machine      : " + (machMap[mach] || ("0x" + mach.toString(16))),
      "Format       : " + (magic===0x20b?"PE32+ (64-bit)":magic===0x10b?"PE32 (32-bit)":("0x"+magic.toString(16))),
      "Compiled UTC : " + new Date(ts * 1000).toISOString(),
      "Entry RVA    : 0x" + ep.toString(16) + " | ImageBase: " + base,
      "Subsystem    : " + (subMap[sub] || sub),
      "Char Flags   : 0x" + chr.toString(16) + ((chr & 0x2000) ? " (DLL)" : " (EXE)"),
      "Protections  : " + (prot.join(", ") || "None flagged"),
      "Sections (" + nSec + "):"
    ];
    var so = oo + optSz;
    for (var i = 0; i < nSec && so + 40 <= u.length; i++, so += 40) {
      var nm = toS(u.slice(so, so+8)).replace(/\0+$/g, "");
      var vs = dv.getUint32(so+8, true), va = dv.getUint32(so+12, true), rs = dv.getUint32(so+16, true), sc = dv.getUint32(so+36, true);
      var fl = ((sc&0x20000000)?"X":"") + ((sc&0x40000000)?"R":"") + ((sc&0x80000000)?"W":"");
      out.push("  " + nm.padEnd(8) + " RVA=0x" + va.toString(16).padStart(6,"0") + " VSize=" + vs + " Raw=" + rs + " [" + (fl||"-") + "]");
    }
    return out.join("\n");
  }

  function parsePNG(u) {
    if (u.length < 24 || u[0]!==0x89 || u[1]!==0x50 || u[2]!==0x4E || u[3]!==0x47) return { text:"Not a PNG file.", ihdrBad:false };
    var dv = new DataView(u.buffer, u.byteOffset, u.byteLength), pos = 8, lines = ["=== PNG CHUNKS ==="], ihdrBad = false, iendEnd = 0;
    while (pos + 12 <= u.length) {
      var len = dv.getUint32(pos, false);
      var type = toS(u.slice(pos + 4, pos + 8));
      var dataStart = pos + 8, dataEnd = dataStart + len;
      if (dataEnd + 4 > u.length) { lines.push("! Truncated chunk '" + type + "' at 0x" + pos.toString(16)); break; }
      var stored = dv.getUint32(dataEnd, false);
      var calc = crc32(u, pos + 4, dataEnd);
      var ok = stored === calc;
      var extra = "";
      if (type === "IHDR" && len >= 13) {
        var w = dv.getUint32(dataStart, false), h = dv.getUint32(dataStart + 4, false);
        extra = " | " + w + "x" + h + " bit=" + u[dataStart+8] + " color=" + u[dataStart+9];
        if (!ok) ihdrBad = { pos: dataStart, stored: stored, w: w, h: h, chunkEnd: dataEnd };
      } else if (type === "tEXt" || type === "iTXt") {
        extra = " | \"" + toS(u.slice(dataStart, Math.min(dataEnd, dataStart + 180))).replace(/\0/g, ": ") + "\"";
      }
      lines.push(type.padEnd(4) + " @0x" + pos.toString(16).padStart(6,"0") + " len=" + String(len).padStart(7) + " CRC=" + ("00000000"+stored.toString(16)).slice(-8) + (ok?" OK":" BAD(exp "+("00000000"+calc.toString(16)).slice(-8)+")") + extra);
      pos = dataEnd + 4;
      if (type === "IEND") { iendEnd = pos; break; }
    }
    if (iendEnd && iendEnd < u.length) {
      lines.push("", "!!! TRAILING OVERLAY AFTER IEND: " + (u.length - iendEnd) + " bytes starting at 0x" + iendEnd.toString(16) + " !!!");
      lines.push("Preview: " + Array.from(u.slice(iendEnd, iendEnd + 64), function (b) { return b >= 32 && b <= 126 ? String.fromCharCode(b) : "."; }).join(""));
    }
    return { text: lines.join("\n"), ihdrBad: ihdrBad };
  }

  function parseJPEG(u) {
    if (u.length < 4 || u[0]!==0xFF || u[1]!==0xD8) return "Not a JPEG file.";
    var dv = new DataView(u.buffer, u.byteOffset, u.byteLength), pos = 2, out = ["=== JPEG SEGMENTS ==="], eoi = 0;
    while (pos + 2 <= u.length) {
      if (u[pos] !== 0xFF) { pos++; continue; }
      while (pos < u.length && u[pos] === 0xFF) pos++;
      var mk = u[pos++];
      if (mk === 0xD9) { out.push("EOI  @0x" + (pos-2).toString(16)); eoi = pos; break; }
      if (mk === 0xDA) { out.push("SOS  @0x" + (pos-2).toString(16) + " (scan data starts)");
        for (var j = u.length - 2; j >= pos; j--) if (u[j]===0xFF && u[j+1]===0xD9) { eoi = j + 2; break; }
        break;
      }
      if (pos + 2 > u.length) break;
      var len = dv.getUint16(pos, false);
      var ds = pos + 2, de = pos + len;
      if (mk === 0xFE) out.push("COM  len=" + (len-2) + " : \"" + toS(u.slice(ds, Math.min(de, ds+200))) + "\"");
      else if (mk === 0xC0 || mk === 0xC2) out.push((mk===0xC0?"SOF0":"SOF2") + " " + dv.getUint16(ds+3,false) + "x" + dv.getUint16(ds+1,false));
      else if (mk === 0xE1) {
        var hdr = toS(u.slice(ds, ds+6));
        out.push("APP1 len=" + (len-2) + " (" + hdr.replace(/\0/g,"") + ")");
        var ascii = Array.from(u.slice(ds, Math.min(de, ds+600)), function (b) { return b>=32&&b<=126?String.fromCharCode(b):" "; }).join("").replace(/\s+/g," ").trim();
        if (ascii) out.push("  EXIF/XMP text: " + ascii.slice(0, 260));
        if (toS(u.slice(ds, de)).indexOf("GPS") >= 0) out.push("  [GPS marker bytes present!]");
      } else out.push("FF" + ("0"+mk.toString(16)).slice(-2).toUpperCase() + " len=" + len);
      pos = de;
    }
    if (eoi && eoi < u.length) out.push("", "!!! TRAILING BYTES AFTER FFD9: " + (u.length - eoi) + " bytes @0x" + eoi.toString(16) + " !!!");
    return out.join("\n");
  }

  function parseWAV(u) {
    if (u.length < 44 || toS(u.slice(0,4))!=="RIFF" || toS(u.slice(8,12))!=="WAVE") return "Not a RIFF/WAVE audio file.";
    var dv = new DataView(u.buffer, u.byteOffset, u.byteLength), pos = 12, out = ["=== WAV HEADER ==="], dataOff = 0, dataSz = 0, bps = 16;
    while (pos + 8 <= u.length) {
      var id = toS(u.slice(pos, pos+4)), sz = dv.getUint32(pos+4, true);
      if (id === "fmt ") {
        var fmt = dv.getUint16(pos+8, true), ch = dv.getUint16(pos+10, true), sr = dv.getUint32(pos+12, true);
        bps = dv.getUint16(pos+22, true);
        out.push("Format: " + (fmt===1?"PCM":fmt) + " | Channels: " + ch + " | SampleRate: " + sr + " Hz | BitDepth: " + bps);
      } else if (id === "data") {
        dataOff = pos + 8; dataSz = sz;
        out.push("data chunk: @0x" + dataOff.toString(16) + " size=" + sz + " bytes");
      } else out.push("chunk '" + id + "' size=" + sz);
      pos += 8 + sz + (sz & 1);
    }
    if (dataOff && dataOff + dataSz < u.length) {
      out.push("!!! TRAILING BYTES AFTER data: " + (u.length - (dataOff + dataSz)) + " bytes !!!");
    }
    if (dataOff && bps === 16) {
      var bits = "", bytes = [];
      for (var i = dataOff; i + 1 < Math.min(u.length, dataOff + 2048); i += 2) {
        bits += (u[i] & 1);
        if (bits.length === 8) { bytes.push(parseInt(bits, 2)); bits = ""; }
      }
      var prev = bytes.map(function (b) { return b >= 32 && b <= 126 ? String.fromCharCode(b) : "."; }).join("");
      out.push("", "Sample LSB (16-bit LE, first 128B): " + prev);
    }
    return out.join("\n");
  }

  function miniBinwalk(u) {
    var sigs = [
      { n:"PNG",    b:[0x89,0x50,0x4E,0x47,0x0D,0x0A,0x1A,0x0A] },
      { n:"JPEG",   b:[0xFF,0xD8,0xFF] },
      { n:"GIF",    b:[0x47,0x49,0x46,0x38,0x39,0x61] },
      { n:"ZIP/PK", b:[0x50,0x4B,0x03,0x04] },
      { n:"PDF",    b:[0x25,0x50,0x44,0x46,0x2D] },
      { n:"7-Zip",  b:[0x37,0x7A,0xBC,0xAF,0x27,0x1C] },
      { n:"GZIP",   b:[0x1F,0x8B,0x08] },
      { n:"BZIP2",  b:[0x42,0x5A,0x68] },
      { n:"XZ",     b:[0xFD,0x37,0x7A,0x58,0x5A,0x00] },
      { n:"RAR",    b:[0x52,0x61,0x72,0x21,0x1A,0x07] },
      { n:"ELF",    b:[0x7F,0x45,0x4C,0x46] },
      { n:"SQLite", b:[0x53,0x51,0x4C,0x69,0x74,0x65,0x20,0x66,0x6F,0x72,0x6D,0x61,0x74,0x20,0x33] },
      { n:"RIFF",   b:[0x52,0x49,0x46,0x46] }
    ];
    var hits = [], cap = Math.min(u.length, 8 * 1024 * 1024);
    for (var i = 0; i < cap && hits.length < 150; i++) {
      var c0 = u[i];
      for (var s = 0; s < sigs.length; s++) {
        var sg = sigs[s];
        if (sg.b[0] !== c0 || i + sg.b.length > u.length) continue;
        var ok = true;
        for (var j = 1; j < sg.b.length; j++) if (u[i + j] !== sg.b[j]) { ok = false; break; }
        if (ok) hits.push("0x" + i.toString(16).padStart(8,"0") + "  " + String(i).padStart(9) + "  " + sg.n);
      }
      if (c0 === 0x78 && i + 1 < u.length && (u[i+1]===0x9C || u[i+1]===0x01 || u[i+1]===0xDA) && ((0x78*256+u[i+1])%31===0) && i>0) {
        hits.push("0x" + i.toString(16).padStart(8,"0") + "  " + String(i).padStart(9) + "  zlib stream header (0x78" + u[i+1].toString(16).toUpperCase() + ")");
      }
    }
    return "Scanned " + cap.toLocaleString() + " bytes (hits capped at 150):\n\n" + (hits.length ? "HEX         DECIMAL    SIGNATURE\n" + hits.join("\n") : "No embedded signatures found.");
  }

  function buildMorseWav(morseStr, freq, wpm) {
    var sr = 22050, dot = 1.2 / Math.max(5, Math.min(45, wpm || 18));
    var samples = [];
    function tone(sec, on) {
      var n = Math.floor(sec * sr), ramp = Math.min(Math.floor(0.005 * sr), Math.floor(n / 4));
      for (var i = 0; i < n; i++) {
        var env = on ? 1 : 0;
        if (on && i < ramp) env = i / ramp;
        else if (on && i > n - ramp) env = (n - i) / ramp;
        samples.push(Math.round(env * 16000 * Math.sin(2 * Math.PI * freq * (i / sr))));
      }
    }
    morseStr.split("").forEach(function (ch) {
      if (ch === ".") { tone(dot, true); tone(dot, false); }
      else if (ch === "-") { tone(dot * 3, true); tone(dot, false); }
      else if (ch === " ") tone(dot * 2, false);
      else if (ch === "/") tone(dot * 6, false);
    });
    var dataLen = samples.length * 2, buf = new ArrayBuffer(44 + dataLen), dv = new DataView(buf);
    function wr(o, st) { for (var i = 0; i < st.length; i++) dv.setUint8(o + i, st.charCodeAt(i)); }
    wr(0,"RIFF"); dv.setUint32(4, 36 + dataLen, true); wr(8,"WAVE"); wr(12,"fmt ");
    dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true);
    dv.setUint32(24, sr, true); dv.setUint32(28, sr * 2, true); dv.setUint16(32, 2, true); dv.setUint16(34, 16, true);
    wr(36,"data"); dv.setUint32(40, dataLen, true);
    for (var i = 0; i < samples.length; i++) dv.setInt16(44 + i * 2, samples[i], true);
    return new Blob([buf], { type: "audio/wav" });
  }

  function initWorkspace() {
    var wrap = document.querySelector(".bs-tools-wrap");
    var modeBar = document.getElementById("bs-mode-bar");
    if (!wrap || !modeBar || document.getElementById("bs-mode-lab")) return;

    /* Add Lab tab & Ctrl+K trigger to top mode bar */
    var labBtn = document.createElement("button");
    labBtn.type = "button"; labBtn.className = "bs-mode-btn";
    labBtn.setAttribute("data-mode", "lab");
    labBtn.textContent = "LAB & WORKSPACE";
    modeBar.appendChild(labBtn);

    var palBtn = document.createElement("button");
    palBtn.type = "button"; palBtn.className = "bs-t-btn";
    palBtn.id = "bs-open-pal";
    palBtn.textContent = "CTRL+K";
    modeBar.appendChild(palBtn);

    /* Favorites bar right below mode bar (Feature 95) */
    var favStrip = document.createElement("div");
    favStrip.className = "bs-fav-strip"; favStrip.id = "bs-fav-strip";
    modeBar.insertAdjacentElement("afterend", favStrip);

    function renderFavs() {
      var favs = loadJSON(KEY_FAVS, []), tools = allTools(), map = {};
      tools.forEach(function (t) { map[t.id] = t; });
      if (!favs.length) {
        favStrip.innerHTML = '<span>PINNED: none yet &mdash; press <b>Ctrl+K</b> and click &#9734; on any tool to pin it here.</span>';
        return;
      }
      favStrip.innerHTML = '<span>PINNED:</span>' + favs.map(function (id) {
        var t = map[id]; if (!t) return "";
        return '<button type="button" class="bs-lab-pill" data-fav-jump="' + escHtml(id) + '">&#9733; ' + escHtml(t.name) + '</button>';
      }).join("");
    }
    favStrip.addEventListener("click", function (e) {
      var b = e.target.closest("[data-fav-jump]"); if (!b) return;
      var t = allTools().find(function (x) { return x.id === b.getAttribute("data-fav-jump"); });
      if (t) jumpToArsenalTool(t);
    });

    /* Build Lab & Workspace pane */
    var pane = document.createElement("div");
    pane.id = "bs-mode-lab"; pane.className = "bs-mode-pane is-hidden";
    pane.innerHTML =
      '<div class="bs-lab-subnav" id="bs-lab-subnav">' +
        '<button type="button" class="bs-lab-tab is-active" data-ltab="files">FILE DROP LAB</button>' +
        '<button type="button" class="bs-lab-tab" data-ltab="pipe">RECIPE PIPELINE &amp; BATCH</button>' +
        '<button type="button" class="bs-lab-tab" data-ltab="utils">ASCII &amp; MORSE AUDIO</button>' +
        '<button type="button" class="bs-lab-tab" data-ltab="track">FLAGS, CLOCK &amp; WRITEUP</button>' +
      '</div>' +

      /* TAB 1: FILE DROP LAB (53,54,61-67) */
      '<div class="bs-lab-panel" data-lpanel="files">' +
        '<div class="bs-lab-card">' +
          '<span class="bs-t-label">OFFLINE FILE DROP LAB (TRIAGE, ELF, PE, PNG CHUNKS &amp; CRC FIXER, JPEG EXIF, WAV, BINWALK)</span>' +
          '<label class="bs-lab-drop" id="bs-fdrop">' +
            '<b>Drop any local file here (or click to browse)</b>' +
            '<span>100% offline in browser RAM &mdash; nothing is uploaded anywhere.</span>' +
            '<input type="file" id="bs-finput" style="display:none" />' +
          '</label>' +
          '<div class="bs-lab-row" id="bs-fbadges"></div>' +
          '<div class="bs-lab-row">' +
            '<button type="button" class="bs-t-btn" id="bs-f-fixpng" disabled>BRUTE &amp; FIX PNG IHDR CRC32</button>' +
            '<button type="button" class="bs-t-btn" id="bs-f-dlfixed" style="display:none">DOWNLOAD PATCHED PNG</button>' +
            '<button type="button" class="bs-t-btn" id="bs-f-strings">SWEEP STRINGS</button>' +
          '</div>' +
          '<pre class="bs-lab-pre" id="bs-freport">Drop a file to inspect headers, hashes (MD5 + SHA-256), entropy, embedded signatures, and metadata.</pre>' +
        '</div>' +
        '<div class="bs-lab-card">' +
          '<span class="bs-t-label">CANVAS BIT-PLANE &amp; LSB VISUALIZER (PNG / BMP / JPEG / GIF)</span>' +
          '<div class="bs-lab-row">' +
            '<select id="bs-lsb-ch" class="bs-lab-select"><option value="RGB">RGB</option><option value="R">Red (R)</option><option value="G">Green (G)</option><option value="B">Blue (B)</option><option value="A">Alpha (A)</option></select>' +
            '<select id="bs-lsb-bit" class="bs-lab-select">' +
              '<option value="0">Bit 0 (LSB)</option><option value="1">Bit 1</option><option value="2">Bit 2</option><option value="3">Bit 3</option>' +
              '<option value="4">Bit 4</option><option value="5">Bit 5</option><option value="6">Bit 6</option><option value="7">Bit 7 (MSB)</option>' +
            '</select>' +
            '<button type="button" class="bs-t-btn" id="bs-lsb-extract">EXTRACT LSB TEXT</button>' +
          '</div>' +
          '<canvas id="bs-lsb-canvas" class="bs-lab-canvas" width="320" height="140"></canvas>' +
          '<pre class="bs-lab-pre" id="bs-lsb-out">Drop an image above to visualize bit-planes and extract hidden LSB bytes.</pre>' +
        '</div>' +
      '</div>' +

      /* TAB 2: RECIPE PIPELINE, BATCH, HISTORY, DOWNLOAD (89,90,93,96,97,100) */
      '<div class="bs-lab-panel is-hidden" data-lpanel="pipe">' +
        '<div class="bs-lab-card">' +
          '<span class="bs-t-label">SMART INPUT AUTO-DETECT</span>' +
          '<textarea id="bs-pipe-in" class="bs-lab-ta" placeholder="Paste ciphertext / input for Pipeline or Batch processor..."></textarea>' +
          '<div class="bs-lab-row" id="bs-detect-bar"><span style="font-size:0.62rem;color:rgba(255,255,255,0.48)">Paste text above to auto-detect formats.</span></div>' +
        '</div>' +
        '<div class="bs-lab-card">' +
          '<div class="bs-lab-row" style="justify-content:space-between">' +
            '<span class="bs-t-label">MULTI-STEP RECIPE PIPELINE (ALL 180 ARSENAL TOOLS)</span>' +
            '<div class="bs-lab-row">' +
              '<select id="bs-pipe-pick" class="bs-lab-select"></select>' +
              '<button type="button" class="bs-t-btn" id="bs-pipe-add">+ ADD STEP</button>' +
              '<button type="button" class="bs-t-btn" id="bs-pipe-run">RUN RECIPE</button>' +
              '<button type="button" class="bs-t-btn" id="bs-pipe-clr">CLEAR</button>' +
            '</div>' +
          '</div>' +
          '<div id="bs-pipe-steps" style="display:flex;flex-direction:column;gap:6px"></div>' +
          '<div class="bs-lab-row">' +
            '<input type="text" id="bs-rec-name" class="bs-lab-input" placeholder="Recipe name" />' +
            '<button type="button" class="bs-t-btn" id="bs-rec-save">SAVE RECIPE</button>' +
            '<select id="bs-rec-saved" class="bs-lab-select"><option value="">Load saved...</option></select>' +
            '<button type="button" class="bs-t-btn" id="bs-rec-exp">EXPORT JSON</button>' +
            '<label class="bs-t-btn" style="display:inline-flex;align-items:center;cursor:pointer">IMPORT JSON<input type="file" id="bs-rec-imp" accept=".json" style="display:none" /></label>' +
          '</div>' +
          '<pre class="bs-lab-pre" id="bs-pipe-out">Add one or more steps above and click RUN RECIPE.</pre>' +
          '<div class="bs-lab-row">' +
            '<button type="button" class="bs-t-btn" id="bs-out-copy">COPY OUTPUT</button>' +
            '<button type="button" class="bs-t-btn" data-dl="txt">DOWNLOAD .TXT</button>' +
            '<button type="button" class="bs-t-btn" data-dl="bin">DOWNLOAD .BIN</button>' +
            '<button type="button" class="bs-t-btn" data-dl="json">DOWNLOAD .JSON</button>' +
            '<button type="button" class="bs-t-btn" data-dl="md">DOWNLOAD .MD</button>' +
          '</div>' +
        '</div>' +
        '<div class="bs-lab-grid2">' +
          '<div class="bs-lab-card">' +
            '<span class="bs-t-label">BATCH LINE-BY-LINE PROCESSOR</span>' +
            '<div class="bs-lab-row">' +
              '<select id="bs-batch-pick" class="bs-lab-select"></select>' +
              '<input type="text" id="bs-batch-key" class="bs-lab-input" placeholder="Optional key" style="width:120px" />' +
              '<button type="button" class="bs-t-btn" id="bs-batch-run">RUN LINES</button>' +
            '</div>' +
            '<pre class="bs-lab-pre" id="bs-batch-out">Runs selected tool on every non-empty line in the Input box above.</pre>' +
          '</div>' +
          '<div class="bs-lab-card">' +
            '<div class="bs-lab-row" style="justify-content:space-between"><span class="bs-t-label">SESSION HISTORY / UNDO (LAST 20)</span><button type="button" class="bs-t-btn" id="bs-hist-clr">CLEAR</button></div>' +
            '<pre class="bs-lab-pre" id="bs-hist-list" style="max-height:220px">No runs recorded yet.</pre>' +
          '</div>' +
        '</div>' +
      '</div>' +

      /* TAB 3: INTERACTIVE ASCII & MORSE AUDIO (58, 69) */
      '<div class="bs-lab-panel is-hidden" data-lpanel="utils">' +
        '<div class="bs-lab-card">' +
          '<span class="bs-t-label">MORSE AUDIO PLAYER &amp; .WAV SYNTHESIZER</span>' +
          '<div class="bs-lab-row">' +
            '<input type="text" id="bs-morse-in" class="bs-lab-input" placeholder="Type text OR Morse (.- / ...)" style="flex:1 1 240px" value="HELLO CTF" />' +
            '<input type="number" id="bs-morse-hz" class="bs-lab-input" value="700" min="250" max="1800" style="width:82px" title="Tone Hz" />' +
            '<input type="number" id="bs-morse-wpm" class="bs-lab-input" value="18" min="5" max="40" style="width:74px" title="WPM" />' +
            '<button type="button" class="bs-t-btn" id="bs-morse-play">PLAY</button>' +
            '<button type="button" class="bs-t-btn" id="bs-morse-stop">STOP</button>' +
            '<button type="button" class="bs-t-btn" id="bs-morse-wav">DOWNLOAD .WAV</button>' +
          '</div>' +
          '<pre class="bs-lab-pre" id="bs-morse-code">.... . .-.. .-.. --- / -.-. - ..-.</pre>' +
        '</div>' +
        '<div class="bs-lab-card">' +
          '<div class="bs-lab-row" style="justify-content:space-between"><span class="bs-t-label">INTERACTIVE ASCII TABLE (0x00 &ndash; 0x7F, CLICK ANY CELL TO COPY \\xXX)</span><span id="bs-ascii-msg" style="font-size:0.62rem;color:#4ade80"></span></div>' +
          '<div class="bs-ascii-grid" id="bs-ascii-grid"></div>' +
        '</div>' +
      '</div>' +

      /* TAB 4: FLAGS, DUAL CLOCK/STOPWATCH, WRITEUP EXPORTER (91, 92, 99) */
      '<div class="bs-lab-panel is-hidden" data-lpanel="track">' +
        '<div class="bs-lab-card">' +
          '<span class="bs-t-label">DUAL CLOCK (UTC / PKT), EVENT COUNTDOWN &amp; SOLVE STOPWATCH</span>' +
          '<div class="bs-clk-strip">' +
            '<div class="bs-clk-box"><small>UTC TIME</small><strong id="bs-clk-utc">--:--:--</strong></div>' +
            '<div class="bs-clk-box"><small>PKT (KARACHI UTC+5)</small><strong id="bs-clk-pkt">--:--:--</strong></div>' +
            '<div class="bs-clk-box"><small>SOLVE STOPWATCH</small><strong id="bs-clk-sw">00:00:00</strong></div>' +
          '</div>' +
          '<div class="bs-lab-row">' +
            '<input type="text" id="bs-cd-name" class="bs-lab-input" placeholder="CTF Name (e.g. PROCOM\'27)" style="width:180px" />' +
            '<input type="datetime-local" id="bs-cd-date" class="bs-lab-input" />' +
            '<button type="button" class="bs-t-btn" id="bs-cd-save">SET COUNTDOWN</button>' +
            '<span id="bs-cd-out" style="font-size:0.70rem;color:#f5c542;font-weight:800"></span>' +
            '<button type="button" class="bs-t-btn" id="bs-sw-tgl">START SW</button>' +
            '<button type="button" class="bs-t-btn" id="bs-sw-rst">RESET SW</button>' +
          '</div>' +
        '</div>' +
        '<div class="bs-lab-card">' +
          '<div class="bs-lab-row" style="justify-content:space-between">' +
            '<span class="bs-t-label" id="bs-flag-stats">LOCAL CTF FLAG &amp; SOLVE TRACKER (0 SOLVES / 0 PTS)</span>' +
            '<div class="bs-lab-row">' +
              '<button type="button" class="bs-t-btn" id="bs-flag-md">EXPORT WRITEUP .MD</button>' +
              '<button type="button" class="bs-t-btn" id="bs-flag-csv">EXPORT .CSV</button>' +
              '<button type="button" class="bs-t-btn" id="bs-flag-json">EXPORT .JSON</button>' +
            '</div>' +
          '</div>' +
          '<div class="bs-lab-row">' +
            '<input type="text" id="bs-fl-name" class="bs-lab-input" placeholder="Challenge name" style="flex:1 1 150px" />' +
            '<select id="bs-fl-cat" class="bs-lab-select"><option>Web</option><option>Crypto</option><option>Forensics</option><option>Pwn</option><option>Rev</option><option>OSINT</option><option>Misc</option></select>' +
            '<input type="number" id="bs-fl-pts" class="bs-lab-input" placeholder="Pts" value="100" style="width:76px" />' +
            '<input type="text" id="bs-fl-flag" class="bs-lab-input" placeholder="flag{...}" style="flex:1 1 170px" />' +
            '<input type="text" id="bs-fl-note" class="bs-lab-input" placeholder="Short notes / tools used" style="flex:1 1 180px" />' +
            '<button type="button" class="bs-t-btn" id="bs-fl-add">+ SAVE</button>' +
          '</div>' +
          '<div style="overflow-x:auto"><table class="bs-lab-table" id="bs-fl-table"><thead><tr><th>CHALLENGE</th><th>CAT</th><th>PTS</th><th>FLAG</th><th>NOTES</th><th></th></tr></thead><tbody></tbody></table></div>' +
        '</div>' +
      '</div>';

    wrap.appendChild(pane);

    /* Switch main mode cleanly */
    modeBar.addEventListener("click", function (e) {
      var b = e.target.closest("[data-mode]"); if (!b) return;
      var m = b.getAttribute("data-mode");
      if (m === "lab") {
        modeBar.querySelectorAll("[data-mode]").forEach(function (x) { x.classList.toggle("is-active", x === b); });
        wrap.querySelectorAll(".bs-mode-pane").forEach(function (p) { if (p.id !== "bs-mode-lab") p.classList.add("is-hidden"); });
        pane.classList.remove("is-hidden");
      } else {
        pane.classList.add("is-hidden");
      }
    });
    document.addEventListener("click", function (e) { if (e.target.closest("#bs-ar-toauto")) pane.classList.add("is-hidden"); });

    /* Lab sub-tab switcher */
    var subNav = document.getElementById("bs-lab-subnav");
    subNav.addEventListener("click", function (e) {
      var t = e.target.closest("[data-ltab]"); if (!t) return;
      var id = t.getAttribute("data-ltab");
      subNav.querySelectorAll("[data-ltab]").forEach(function (x) { x.classList.toggle("is-active", x === t); });
      pane.querySelectorAll("[data-lpanel]").forEach(function (p) { p.classList.toggle("is-hidden", p.getAttribute("data-lpanel") !== id); });
    });

    /* --- FILE DROP LAB LOGIC --- */
    var curFileBytes = null, curFileName = "", curPngInfo = null, patchedPngBlob = null, curImgObj = null;
    var fDrop = document.getElementById("bs-fdrop"), fInput = document.getElementById("bs-finput");
    var fRep = document.getElementById("bs-freport"), fBadges = document.getElementById("bs-fbadges");
    var fixBtn = document.getElementById("bs-f-fixpng"), dlFixed = document.getElementById("bs-f-dlfixed");
    var lsbCanvas = document.getElementById("bs-lsb-canvas"), lsbOut = document.getElementById("bs-lsb-out");

    function renderBitPlane() {
      if (!curImgObj) return;
      var w = curImgObj.width, h = curImgObj.height;
      lsbCanvas.width = w; lsbCanvas.height = h;
      var ctx = lsbCanvas.getContext("2d");
      ctx.drawImage(curImgObj, 0, 0);
      var img = ctx.getImageData(0, 0, w, h), d = img.data;
      var ch = document.getElementById("bs-lsb-ch").value, bit = parseInt(document.getElementById("bs-lsb-bit").value, 10) || 0;
      for (var i = 0; i < d.length; i += 4) {
        if (ch === "RGB") {
          d[i]   = ((d[i]   >> bit) & 1) * 255;
          d[i+1] = ((d[i+1] >> bit) & 1) * 255;
          d[i+2] = ((d[i+2] >> bit) & 1) * 255;
        } else {
          var idx = { R:0, G:1, B:2, A:3 }[ch], v = ((d[i + idx] >> bit) & 1) * 255;
          d[i] = d[i+1] = d[i+2] = v;
        }
        d[i+3] = 255;
      }
      ctx.putImageData(img, 0, 0);
    }
    document.getElementById("bs-lsb-ch").addEventListener("change", renderBitPlane);
    document.getElementById("bs-lsb-bit").addEventListener("change", renderBitPlane);
    document.getElementById("bs-lsb-extract").addEventListener("click", function () {
      if (!curImgObj) { lsbOut.textContent = "Drop an image first."; return; }
      var c = document.createElement("canvas"); c.width = curImgObj.width; c.height = Math.min(curImgObj.height, 8);
      var ctx = c.getContext("2d"); ctx.drawImage(curImgObj, 0, 0);
      var d = ctx.getImageData(0, 0, c.width, c.height).data, bit = parseInt(document.getElementById("bs-lsb-bit").value, 10) || 0;
      var ch = document.getElementById("bs-lsb-ch").value, bits = "";
      for (var i = 0; i < d.length && bits.length < 4096; i += 4) {
        if (ch === "RGB") bits += ((d[i]>>bit)&1) + "" + ((d[i+1]>>bit)&1) + ((d[i+2]>>bit)&1);
        else bits += ((d[i + ({R:0,G:1,B:2,A:3}[ch])] >> bit) & 1);
      }
      var bytes = [];
      for (var j = 0; j + 8 <= bits.length; j += 8) bytes.push(parseInt(bits.slice(j, j+8), 2));
      var asc = bytes.map(function (b) { return b >= 32 && b <= 126 ? String.fromCharCode(b) : "."; }).join("");
      lsbOut.textContent = "Extracted " + bytes.length + " bytes (ch=" + ch + ", bit=" + bit + ", MSB-first):\n\n" + asc;
    });

    function handleFile(file) {
      if (!file) return;
      curFileName = file.name; patchedPngBlob = null; dlFixed.style.display = "none";
      var reader = new FileReader();
      reader.onload = function () {
        var u = new Uint8Array(reader.result); curFileBytes = u;
        var ext = (file.name.indexOf(".") >= 0 ? file.name.split(".").pop().toLowerCase() : "");
        var mg = detectMagic(u), ent = calcEntropy(u);
        var mismatch = mg.ext && mg.ext.indexOf(ext) < 0;
        fBadges.innerHTML =
          '<span class="bs-lab-pill ok">' + escHtml(file.name) + ' (' + u.length.toLocaleString() + ' B)</span>' +
          '<span class="bs-lab-pill">' + escHtml(mg.name) + '</span>' +
          '<span class="bs-lab-pill ' + (ent > 7.5 ? 'warn' : 'ok') + '">Entropy: ' + ent.toFixed(3) + '</span>' +
          (mismatch ? '<span class="bs-lab-pill warn">EXT MISMATCH! (.' + escHtml(ext) + ')</span>' : '');
        var sec = ["=== FILE TRIAGE ===", "Name    : " + file.name, "Size    : " + u.length.toLocaleString() + " bytes",
          "Magic   : " + mg.name + (mismatch ? " [MISMATCH vs ." + ext + "]" : ""),
          "Entropy : " + ent.toFixed(4) + " / 8.0000" + (ent > 7.5 ? " (likely encrypted/compressed)" : ""),
          "MD5     : " + (u.length <= 20*1024*1024 ? md5Hex(u) : "(skipped >20MB)"),
          "SHA-256 : " + (u.length <= 20*1024*1024 ? sha256Hex(u) : "(skipped >20MB)")];
        curPngInfo = null; fixBtn.disabled = true;
        if (mg.name === "ELF Binary") sec.push("", parseELF(u));
        else if (mg.name.indexOf("PE / DOS") === 0) sec.push("", parsePE(u));
        else if (mg.name === "PNG Image") {
          curPngInfo = parsePNG(u); sec.push("", curPngInfo.text);
          fixBtn.disabled = !curPngInfo.ihdrBad;
        } else if (mg.name === "JPEG Image") sec.push("", parseJPEG(u));
        else if (mg.name === "WAV Audio") sec.push("", parseWAV(u));
        sec.push("", "=== MINI-BINWALK ===", miniBinwalk(u));
        fRep.textContent = sec.join("\n");

        if (/^(PNG|JPEG|GIF|BMP)/.test(mg.name)) {
          var img = new Image(), url = URL.createObjectURL(file);
          img.onload = function () { curImgObj = img; renderBitPlane(); URL.revokeObjectURL(url); };
          img.src = url;
        } else { curImgObj = null; }
      };
      reader.readAsArrayBuffer(file);
    }
    fInput.addEventListener("change", function () { handleFile(fInput.files[0]); });
    fDrop.addEventListener("dragover", function (e) { e.preventDefault(); fDrop.classList.add("is-over"); });
    fDrop.addEventListener("dragleave", function () { fDrop.classList.remove("is-over"); });
    fDrop.addEventListener("drop", function (e) { e.preventDefault(); fDrop.classList.remove("is-over"); handleFile(e.dataTransfer.files[0]); });

    fixBtn.addEventListener("click", function () {
      if (!curFileBytes || !curPngInfo || !curPngInfo.ihdrBad) return;
      var info = curPngInfo.ihdrBad, target = info.stored, buf = new Uint8Array(curFileBytes.slice(12, 29)), dv = new DataView(buf.buffer);
      var found = null;
      for (var h = 1; h <= 4096 && !found; h++) { dv.setUint32(4, info.w, false); dv.setUint32(8, h, false); if (crc32(buf) === target) found = [info.w, h]; }
      if (!found) for (var w = 1; w <= 4096 && !found; w++) { dv.setUint32(4, w, false); dv.setUint32(8, info.h, false); if (crc32(buf) === target) found = [w, info.h]; }
      if (!found) for (var wy = 1; wy <= 1200 && !found; wy++) { dv.setUint32(4, wy, false); for (var hy = 1; hy <= 1200; hy++) { dv.setUint32(8, hy, false); if (crc32(buf) === target) { found = [wy, hy]; break; } } }
      if (found) {
        var patched = new Uint8Array(curFileBytes), pdv = new DataView(patched.buffer);
        pdv.setUint32(16, found[0], false); pdv.setUint32(20, found[1], false);
        patchedPngBlob = new Blob([patched], { type: "image/png" });
        dlFixed.style.display = "inline-block";
        fRep.textContent = ">>> IHDR CRC32 MATCH FOUND: " + found[0] + " x " + found[1] + " (was " + info.w + " x " + info.h + ")! Click DOWNLOAD PATCHED PNG.\n\n" + fRep.textContent;
      } else {
        fRep.textContent = ">>> No match found within 4096 (single-axis) / 1200x1200 grid.\n\n" + fRep.textContent;
      }
    });
    dlFixed.addEventListener("click", function () { if (patchedPngBlob) downloadBlob(patchedPngBlob, "fixed_" + (curFileName || "image.png"), "image/png"); });
    document.getElementById("bs-f-strings").addEventListener("click", function () {
      if (!curFileBytes) return;
      var hits = [], cur = "", lim = Math.min(curFileBytes.length, 2 * 1024 * 1024);
      for (var i = 0; i < lim && hits.length < 300; i++) {
        var b = curFileBytes[i];
        if (b >= 32 && b <= 126) cur += String.fromCharCode(b);
        else { if (cur.length >= 6) hits.push(cur); cur = ""; }
      }
      if (cur.length >= 6) hits.push(cur);
      fRep.textContent = "=== PRINTABLE STRINGS (>=6 chars, first 300) ===\n" + (hits.join("\n") || "(none)");
    });

    /* --- PIPELINE, BATCH, AUTO-DETECT, HISTORY, DOWNLOAD --- */
    var tools = allTools(), toolMap = {};
    tools.forEach(function (t) { toolMap[t.id] = t; });
    var optHtml = tools.map(function (t) { return '<option value="' + escHtml(t.id) + '">' + escHtml(t.cat + " | " + t.name) + '</option>'; }).join("");
    document.getElementById("bs-pipe-pick").innerHTML = optHtml;
    document.getElementById("bs-batch-pick").innerHTML = optHtml;

    var pipeIn = document.getElementById("bs-pipe-in"), detBar = document.getElementById("bs-detect-bar");
    var pipeSteps = [], pipeWrap = document.getElementById("bs-pipe-steps"), pipeOut = document.getElementById("bs-pipe-out"), lastOut = "";

    function pushHist(label, inp, out) {
      var h = loadJSON(KEY_HIST, []);
      h.unshift({ ts: new Date().toISOString().slice(11,19), label: label, inp: String(inp).slice(0,40), out: String(out).slice(0,60) });
      saveJSON(KEY_HIST, h.slice(0, 20));
      renderHist();
    }
    function renderHist() {
      var h = loadJSON(KEY_HIST, []);
      document.getElementById("bs-hist-list").textContent = h.length ? h.map(function (x, i) {
        return (i+1) + ". [" + x.ts + "] " + x.label + " | in=\"" + x.inp.replace(/\n/g," ") + "\" -> \"" + x.out.replace(/\n/g," ") + "\"";
      }).join("\n") : "No runs recorded yet.";
    }
    document.getElementById("bs-hist-clr").addEventListener("click", function () { saveJSON(KEY_HIST, []); renderHist(); });

    pipeIn.addEventListener("input", function () {
      var hits = detectInput(pipeIn.value);
      detBar.innerHTML = hits.length ? hits.map(function (h) {
        return '<button type="button" class="bs-lab-pill" data-det-q="' + escHtml(h.q) + '">DETECTED: ' + escHtml(h.label) + ' &rarr;</button>';
      }).join("") : '<span style="font-size:0.62rem;color:rgba(255,255,255,0.48)">No specific format matched yet.</span>';
    });
    detBar.addEventListener("click", function (e) {
      var b = e.target.closest("[data-det-q]"); if (!b) return;
      var q = b.getAttribute("data-det-q").toLowerCase();
      var t = tools.find(function (x) { return x.name.toLowerCase().indexOf(q) >= 0; });
      if (t) jumpToArsenalTool(t);
    });

    function renderPipe() {
      pipeWrap.innerHTML = pipeSteps.length ? pipeSteps.map(function (st, i) {
        var t = toolMap[st.id];
        return '<div class="bs-pipe-step">' +
          '<b style="color:#f5c542">#' + (i+1) + '</b>' +
          '<span style="font-size:0.68rem">' + escHtml(t ? t.name : st.id) + '</span>' +
          '<input type="text" class="bs-lab-input" data-st-key="' + i + '" value="' + escHtml(st.key || "") + '" placeholder="Optional key" style="width:140px;height:24px" />' +
          '<button type="button" class="bs-t-btn" data-st-del="' + i + '" style="margin-left:auto">REMOVE</button>' +
        '</div>';
      }).join("") : '<span style="font-size:0.64rem;color:rgba(255,255,255,0.46)">No steps added yet.</span>';
    }
    pipeWrap.addEventListener("input", function (e) {
      var k = e.target.getAttribute("data-st-key");
      if (k != null) pipeSteps[parseInt(k, 10)].key = e.target.value;
    });
    pipeWrap.addEventListener("click", function (e) {
      var d = e.target.getAttribute("data-st-del");
      if (d != null) { pipeSteps.splice(parseInt(d, 10), 1); renderPipe(); }
    });
    document.getElementById("bs-pipe-add").addEventListener("click", function () {
      var id = document.getElementById("bs-pipe-pick").value, t = toolMap[id];
      pipeSteps.push({ id: id, key: (t && t.keyDef) || "" }); renderPipe();
    });
    document.getElementById("bs-pipe-clr").addEventListener("click", function () { pipeSteps = []; renderPipe(); pipeOut.textContent = "Cleared."; });
    document.getElementById("bs-pipe-run").addEventListener("click", function () {
      if (!pipeSteps.length) { pipeOut.textContent = "Add at least one step."; return; }
      var cur = pipeIn.value, trace = [];
      try {
        pipeSteps.forEach(function (st, i) {
          var t = toolMap[st.id]; if (!t) throw new Error("Unknown tool: " + st.id);
          cur = String(t.fn(cur, st.key || ""));
          trace.push("[Step " + (i+1) + ": " + t.name + "] (" + cur.length + " chars)\n" + cur.slice(0, 160) + (cur.length > 160 ? "..." : ""));
        });
        lastOut = cur;
        pipeOut.textContent = "=== FINAL OUTPUT ===\n" + cur + "\n\n=== TRACE ===\n" + trace.join("\n\n");
        pushHist("Recipe(" + pipeSteps.length + ")", pipeIn.value, cur);
      } catch (err) {
        pipeOut.textContent = "PIPELINE ERROR: " + err.message;
      }
    });

    function refreshSavedRecs() {
      var r = loadJSON(KEY_RECIPES, {});
      document.getElementById("bs-rec-saved").innerHTML = '<option value="">Load saved...</option>' + Object.keys(r).map(function (n) { return '<option value="' + escHtml(n) + '">' + escHtml(n) + '</option>'; }).join("");
    }
    document.getElementById("bs-rec-save").addEventListener("click", function () {
      var nm = document.getElementById("bs-rec-name").value.trim(); if (!nm) return;
      var r = loadJSON(KEY_RECIPES, {}); r[nm] = pipeSteps; saveJSON(KEY_RECIPES, r); refreshSavedRecs();
    });
    document.getElementById("bs-rec-saved").addEventListener("change", function (e) {
      var r = loadJSON(KEY_RECIPES, {}), nm = e.target.value;
      if (nm && r[nm]) { pipeSteps = r[nm].slice(); renderPipe(); }
    });
    document.getElementById("bs-rec-exp").addEventListener("click", function () {
      downloadBlob(JSON.stringify(loadJSON(KEY_RECIPES, {}), null, 2), "blackstroke-recipes.json", "application/json");
    });
    document.getElementById("bs-rec-imp").addEventListener("change", function (e) {
      var f = e.target.files[0]; if (!f) return;
      var rd = new FileReader();
      rd.onload = function () {
        try {
          var parsed = JSON.parse(rd.result), cur = loadJSON(KEY_RECIPES, {});
          Object.assign(cur, parsed); saveJSON(KEY_RECIPES, cur); refreshSavedRecs();
        } catch (err) { pipeOut.textContent = "Invalid recipe JSON."; }
      };
      rd.readAsText(f);
    });

    document.getElementById("bs-out-copy").addEventListener("click", function () { copyText(lastOut || pipeOut.textContent); });
    pane.querySelectorAll("[data-dl]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var ext = btn.getAttribute("data-dl"), content = lastOut || pipeOut.textContent;
        if (ext === "bin") {
          try { downloadBlob(hex2b(content), "blackstroke-output.bin", "application/octet-stream"); }
          catch (e) { downloadBlob(toB(content), "blackstroke-output.bin", "application/octet-stream"); }
        } else downloadBlob(content, "blackstroke-output." + ext, "text/plain");
      });
    });

    document.getElementById("bs-batch-run").addEventListener("click", function () {
      var id = document.getElementById("bs-batch-pick").value, key = document.getElementById("bs-batch-key").value, t = toolMap[id];
      var lines = pipeIn.value.split(/\r?\n/).filter(function (l) { return l.trim().length > 0; });
      if (!t || !lines.length) { document.getElementById("bs-batch-out").textContent = "Paste lines in input box above."; return; }
      var res = lines.slice(0, 200).map(function (ln) {
        try { return ln + "  =>  " + String(t.fn(ln, key)).replace(/\n/g, " | "); }
        catch (err) { return ln + "  =>  [ERR: " + err.message + "]"; }
      });
      lastOut = res.join("\n");
      document.getElementById("bs-batch-out").textContent = lastOut;
      pushHist("Batch(" + t.name + ")", lines[0], res[0]);
    });

    /* --- ASCII GRID & MORSE AUDIO --- */
    var grid = document.getElementById("bs-ascii-grid"), asciiMsg = document.getElementById("bs-ascii-msg"), cells = [];
    for (var ac = 0; ac < 128; ac++) {
      var hx = "\\x" + ("0" + ac.toString(16)).slice(-2);
      var lbl = ac < 32 ? ASCII_NAMES[ac] : (ac === 127 ? "DEL" : (ac === 32 ? "SPC" : String.fromCharCode(ac)));
      cells.push('<button type="button" class="bs-ascii-cell" data-asc="' + hx + '"><b>' + escHtml(lbl) + '</b>' + ac + ' / ' + hx.replace("\\x","0x") + '</button>');
    }
    grid.innerHTML = cells.join("");
    grid.addEventListener("click", function (e) {
      var b = e.target.closest("[data-asc]"); if (!b) return;
      var v = b.getAttribute("data-asc");
      copyText(v, function () { asciiMsg.textContent = "Copied " + v; setTimeout(function () { asciiMsg.textContent = ""; }, 1200); });
    });

    var mIn = document.getElementById("bs-morse-in"), mCode = document.getElementById("bs-morse-code"), audioCtx = null;
    function getMorse() {
      var raw = mIn.value.trim();
      if (/^[.\-\s/]+$/.test(raw)) return raw;
      return raw.toUpperCase().split("").map(function (c) { return c === " " ? "/" : (MORSE[c] || ""); }).filter(Boolean).join(" ");
    }
    mIn.addEventListener("input", function () { mCode.textContent = getMorse(); });
    document.getElementById("bs-morse-play").addEventListener("click", function () {
      var ms = getMorse(), freq = Number(document.getElementById("bs-morse-hz").value) || 700, wpm = Number(document.getElementById("bs-morse-wpm").value) || 18;
      mCode.textContent = ms;
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      if (audioCtx) try { audioCtx.close(); } catch (e) {}
      audioCtx = new AC();
      var osc = audioCtx.createOscillator(), g = audioCtx.createGain();
      osc.frequency.value = freq; g.gain.value = 0; osc.connect(g); g.connect(audioCtx.destination);
      var dot = 1.2 / Math.max(5, Math.min(45, wpm)), t = audioCtx.currentTime + 0.05;
      ms.split("").forEach(function (ch) {
        if (ch === ".") { g.gain.setValueAtTime(0.22, t); t += dot; g.gain.setValueAtTime(0, t); t += dot; }
        else if (ch === "-") { g.gain.setValueAtTime(0.22, t); t += dot * 3; g.gain.setValueAtTime(0, t); t += dot; }
        else if (ch === " ") t += dot * 2;
        else if (ch === "/") t += dot * 6;
      });
      osc.start(); osc.stop(t + 0.05);
    });
    document.getElementById("bs-morse-stop").addEventListener("click", function () { if (audioCtx) try { audioCtx.close(); audioCtx = null; } catch (e) {} });
    document.getElementById("bs-morse-wav").addEventListener("click", function () {
      var ms = getMorse(), freq = Number(document.getElementById("bs-morse-hz").value) || 700, wpm = Number(document.getElementById("bs-morse-wpm").value) || 18;
      downloadBlob(buildMorseWav(ms, freq, wpm), "morse.wav", "audio/wav");
    });

    /* --- CLOCKS, COUNTDOWN, STOPWATCH & FLAG TRACKER --- */
    var swStart = 0, swElapsed = 0, swRun = false;
    var cdData = loadJSON(KEY_CD, { name: "", date: "" });
    document.getElementById("bs-cd-name").value = cdData.name || "";
    document.getElementById("bs-cd-date").value = cdData.date || "";
    document.getElementById("bs-cd-save").addEventListener("click", function () {
      cdData = { name: document.getElementById("bs-cd-name").value.trim(), date: document.getElementById("bs-cd-date").value };
      saveJSON(KEY_CD, cdData);
    });
    document.getElementById("bs-sw-tgl").addEventListener("click", function (e) {
      if (swRun) { swElapsed += Date.now() - swStart; swRun = false; e.target.textContent = "RESUME SW"; }
      else { swStart = Date.now(); swRun = true; e.target.textContent = "PAUSE SW"; }
    });
    document.getElementById("bs-sw-rst").addEventListener("click", function () { swElapsed = 0; swStart = Date.now(); swRun = false; document.getElementById("bs-sw-tgl").textContent = "START SW"; });
    function fmtDur(ms) {
      var s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sc = s % 60;
      return String(h).padStart(2,"0") + ":" + String(m).padStart(2,"0") + ":" + String(sc).padStart(2,"0");
    }
    function tick() {
      var now = new Date();
      document.getElementById("bs-clk-utc").textContent = now.toISOString().slice(11, 19);
      document.getElementById("bs-clk-pkt").textContent = new Date(now.getTime() + 5 * 3600000).toISOString().slice(11, 19);
      document.getElementById("bs-clk-sw").textContent = fmtDur(swRun ? swElapsed + (Date.now() - swStart) : swElapsed);
      var cdEl = document.getElementById("bs-cd-out");
      if (cdData.date) {
        var diff = Date.parse(cdData.date) - now.getTime();
        if (!Number.isNaN(diff)) {
          var d = Math.floor(Math.abs(diff) / 86400000), h = Math.floor((Math.abs(diff) % 86400000) / 3600000), m = Math.floor((Math.abs(diff) % 3600000) / 60000);
          cdEl.textContent = (cdData.name ? cdData.name + ": " : "") + (diff > 0 ? d + "d " + h + "h " + m + "m left" : "LIVE / ENDED");
        }
      } else cdEl.textContent = "";
    }
    tick(); setInterval(tick, 1000);

    var flBody = document.querySelector("#bs-fl-table tbody"), flStats = document.getElementById("bs-flag-stats");
    function renderFlags() {
      var list = loadJSON(KEY_FLAGS, []), tot = 0;
      list.forEach(function (x) { tot += Number(x.pts) || 0; });
      flStats.textContent = "LOCAL CTF FLAG & SOLVE TRACKER (" + list.length + " SOLVES / " + tot + " PTS)";
      flBody.innerHTML = list.map(function (x, i) {
        return "<tr><td><b>" + escHtml(x.name) + "</b></td><td>" + escHtml(x.cat) + "</td><td>" + escHtml(x.pts) +
          "</td><td><code>" + escHtml(x.flag) + "</code></td><td>" + escHtml(x.note) +
          '</td><td><button type="button" class="bs-t-btn" data-fl-del="' + i + '">DEL</button></td></tr>';
      }).join("");
    }
    document.getElementById("bs-fl-add").addEventListener("click", function () {
      var nm = document.getElementById("bs-fl-name").value.trim(); if (!nm) return;
      var list = loadJSON(KEY_FLAGS, []);
      list.push({ name: nm, cat: document.getElementById("bs-fl-cat").value, pts: Number(document.getElementById("bs-fl-pts").value)||0,
        flag: document.getElementById("bs-fl-flag").value.trim(), note: document.getElementById("bs-fl-note").value.trim(), date: new Date().toISOString().slice(0,10) });
      saveJSON(KEY_FLAGS, list);
      ["bs-fl-name","bs-fl-flag","bs-fl-note"].forEach(function (id) { document.getElementById(id).value = ""; });
      renderFlags();
    });
    flBody.addEventListener("click", function (e) {
      var d = e.target.getAttribute("data-fl-del"); if (d == null) return;
      var list = loadJSON(KEY_FLAGS, []); list.splice(parseInt(d, 10), 1); saveJSON(KEY_FLAGS, list); renderFlags();
    });
    document.getElementById("bs-flag-json").addEventListener("click", function () { downloadBlob(JSON.stringify(loadJSON(KEY_FLAGS, []), null, 2), "ctf-solves.json", "application/json"); });
    document.getElementById("bs-flag-csv").addEventListener("click", function () {
      var rows = ["Name,Category,Points,Flag,Notes,Date"].concat(loadJSON(KEY_FLAGS, []).map(function (x) {
        return [x.name,x.cat,x.pts,x.flag,x.note,x.date].map(function (v) { return '"' + String(v||"").replace(/"/g,'""') + '"'; }).join(",");
      }));
      downloadBlob(rows.join("\n"), "ctf-solves.csv", "text/csv");
    });
    document.getElementById("bs-flag-md").addEventListener("click", function () {
      var md = ["# CTF Writeups", ""].concat(loadJSON(KEY_FLAGS, []).map(function (x) {
        return "## " + x.name + " (" + x.cat + " - " + x.pts + " pts)\n\n" + (x.note || "Notes...") + "\n\n```text\n" + (x.flag || "") + "\n```\n";
      }));
      downloadBlob(md.join("\n"), "ctf-writeups.md", "text/markdown");
    });

    /* --- CTRL+K COMMAND PALETTE (Feature 94) --- */
    var palBg = document.createElement("div");
    palBg.className = "bs-pal-bg is-hidden"; palBg.id = "bs-pal-bg";
    palBg.innerHTML =
      '<div class="bs-pal-box">' +
        '<input type="text" class="bs-pal-in" id="bs-pal-in" placeholder="Jump to any tool (180), CheatSheet command (82), or Lab panel..." />' +
        '<div class="bs-pal-list" id="bs-pal-list"></div>' +
        '<div class="bs-pal-foot">Click tool to jump &bull; Click CheatSheet command to copy (live vars applied) &bull; &#9734; to pin favorite &bull; Esc to close</div>' +
      '</div>';
    document.body.appendChild(palBg);
    var palIn = document.getElementById("bs-pal-in"), palList = document.getElementById("bs-pal-list"), curHits = [];

    function subCS(cmd) {
      var v = loadJSON("bs_v5_cs_vars", {});
      return cmd.replace(/\{(TARGET|DOMAIN|LHOST|LPORT|FILE|WORDLIST|USER|PASS)\}/g, function (t) { var k = t.slice(1,-1); return v[k] ? v[k] : t; });
    }
    function renderPal() {
      var q = palIn.value.trim().toLowerCase(), favs = loadJSON(KEY_FAVS, []), items = [];
      allTools().forEach(function (t) {
        if (!q || (t.name + " " + t.cat + " " + (t.desc||"")).toLowerCase().indexOf(q) >= 0) {
          items.push({ kind:"TOOL", title:t.name, sub:t.cat, id:t.id, ref:t, fav:favs.indexOf(t.id)>=0 });
        }
      });
      var cs = Array.isArray(window.BS_CS_CMDS) ? window.BS_CS_CMDS : [];
      cs.forEach(function (c) {
        if (!q || (c.title + " " + c.cat + " " + c.cmd).toLowerCase().indexOf(q) >= 0) {
          items.push({ kind:"COPY CMD", title:c.title, sub:c.cmd, ref:c });
        }
      });
      [["files","File Drop Lab (ELF/PE/PNG/EXIF/WAV/Binwalk)"],["pipe","Recipe Pipeline & Batch Processor"],["utils","ASCII Grid & Morse Audio Player"],["track","Flag Tracker, Clock & Writeup Exporter"]].forEach(function (l) {
        if (!q || l[1].toLowerCase().indexOf(q) >= 0) items.push({ kind:"LAB", title:l[1], sub:"LAB & WORKSPACE", ref:l[0] });
      });
      curHits = items.slice(0, 60);
      palList.innerHTML = curHits.length ? curHits.map(function (it, idx) {
        var star = it.kind === "TOOL" ? '<button type="button" class="bs-lab-pill" data-pstar="' + escHtml(it.id) + '" style="height:20px;padding:0 6px">' + (it.fav ? "&#9733;" : "&#9734;") + '</button>' : '';
        return '<div class="bs-pal-item" data-pidx="' + idx + '">' +
          '<div style="min-width:0;flex:1"><div><b>' + escHtml(it.title) + '</b></div><div style="font-size:0.6rem;color:rgba(255,255,255,0.48);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + escHtml(it.sub) + '</div></div>' +
          '<div class="bs-lab-row" style="flex:0 0 auto">' + star + '<span class="bs-pal-kind">' + it.kind + '</span></div></div>';
      }).join("") : '<div style="padding:14px;text-align:center;color:rgba(255,255,255,0.45);font-size:0.7rem">No matches.</div>';
    }
    function openPal() { palBg.classList.remove("is-hidden"); palIn.value = ""; renderPal(); setTimeout(function () { palIn.focus(); }, 10); }
    function closePal() { palBg.classList.add("is-hidden"); }
    palBtn.addEventListener("click", openPal);
    palIn.addEventListener("input", renderPal);
    palBg.addEventListener("click", function (e) { if (e.target === palBg) closePal(); });
    palList.addEventListener("click", function (e) {
      var st = e.target.closest("[data-pstar]");
      if (st) {
        e.stopPropagation();
        var id = st.getAttribute("data-pstar"), favs = loadJSON(KEY_FAVS, []), ix = favs.indexOf(id);
        if (ix >= 0) favs.splice(ix, 1); else favs.push(id);
        saveJSON(KEY_FAVS, favs); renderFavs(); renderPal(); return;
      }
      var row = e.target.closest("[data-pidx]"); if (!row) return;
      var it = curHits[parseInt(row.getAttribute("data-pidx"), 10)]; if (!it) return;
      if (it.kind === "TOOL") { jumpToArsenalTool(it.ref); closePal(); }
      else if (it.kind === "COPY CMD") { copyText(subCS(it.ref.cmd), function () { closePal(); }); }
      else if (it.kind === "LAB") {
        labBtn.click();
        var tb = subNav.querySelector('[data-ltab="' + it.ref + '"]'); if (tb) tb.click();
        closePal();
      }
    });
    document.addEventListener("keydown", function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); if (palBg.classList.contains("is-hidden")) openPal(); else closePal(); }
      else if (e.key === "Escape" && !palBg.classList.contains("is-hidden")) closePal();
    });

    renderFavs(); renderPipe(); refreshSavedRecs(); renderHist(); renderFlags();
  }

  function boot() { setTimeout(initWorkspace, 0); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();