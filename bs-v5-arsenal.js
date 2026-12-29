/* BLACK STROKE v5 — 86-TOOL OFFLINE CTF ARSENAL (pure JS, file:// safe) */
(function () {
  "use strict";

  var TE = new TextEncoder();
  var TD = new TextDecoder("utf-8", { fatal: false });
  var B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  var B45 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:";
  var B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
  var B62 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
  var HTML_MAP = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", lbrace: "{", rbrace: "}", lcub: "{", rcub: "}", lowbar: "_" };
  var MORSE = {
    ".-":"A","-...":"B","-.-.":"C","-..":"D",".":"E","..-.":"F","--.":"G","....":"H",
    "..":"I",".---":"J","-.-":"K",".-..":"L","--":"M","-.":"N","---":"O",".--.":"P",
    "--.-":"Q",".-.":"R","...":"S","-":"T","..-":"U","...-":"V",".--":"W","-..-":"X",
    "-.--":"Y","--..":"Z","-----":"0",".----":"1","..---":"2","...--":"3","....-":"4",
    ".....":"5","-....":"6","--...":"7","---..":"8","----.":"9","..--.-":"_",".-.-.-":".",
    "--..--":",","-.-.--":"!","..--..":"?","-....-":"-","-..-.":"/","-.--.":"(","-.--.-":")",
    "---...":":","-.-.-.":";","-...-":"=",".-.-.":"+",".--.-.":"@",".--.--":"{"
  };
  var MORSE_R = {};
  Object.keys(MORSE).forEach(function (k) { if (!MORSE_R[MORSE[k]]) MORSE_R[MORSE[k]] = k; });

  function toB(s) { return TE.encode(s); }
  function toS(b) { return TD.decode(b); }
  function b2hex(b, sep) {
    var out = new Array(b.length);
    for (var i = 0; i < b.length; i++) out[i] = ("0" + b[i].toString(16)).slice(-2);
    return out.join(sep || "");
  }
  function hex2b(s) {
    var c = s.replace(/\\x/gi, "").replace(/0x/gi, "").replace(/[\s:,;\-_]/g, "");
    if (!c.length) return new Uint8Array(0);
    if (c.length % 2 || !/^[0-9a-fA-F]+$/.test(c)) throw new Error("Invalid hex string.");
    var u = new Uint8Array(c.length / 2);
    for (var i = 0; i < u.length; i++) u[i] = parseInt(c.substr(i * 2, 2), 16);
    return u;
  }
  function b64encB(b) {
    var bin = "";
    for (var i = 0; i < b.length; i++) bin += String.fromCharCode(b[i]);
    return btoa(bin);
  }
  function b64decB(s) {
    var c = s.trim().replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/");
    while (c.length % 4) c += "=";
    var bin = atob(c);
    var u = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return u;
  }
  function rl(x, n) { return ((x << n) | (x >>> (32 - n))) >>> 0; }
  function rr(x, n) { return ((x >>> n) | (x << (32 - n))) >>> 0; }
  function rot(s, n) {
    n = ((n % 26) + 26) % 26;
    return s.replace(/[a-zA-Z]/g, function (ch) {
      var c = ch.charCodeAt(0), a = c >= 97 ? 97 : 65;
      return String.fromCharCode(((c - a + n) % 26) + a);
    });
  }
  function rot47(s) {
    return s.replace(/[!-~]/g, function (ch) { return String.fromCharCode(33 + ((ch.charCodeAt(0) + 14) % 94)); });
  }
  function rot5(s) {
    return s.replace(/[0-9]/g, function (ch) { return String.fromCharCode(48 + ((ch.charCodeAt(0) - 43) % 10)); });
  }
  function baseXEnc(b, alph) {
    if (!b.length) return "";
    var base = alph.length, zero = alph[0], n = BigInt("0x" + b2hex(b)), out = "", bb = BigInt(base);
    while (n > 0n) { out = alph[Number(n % bb)] + out; n /= bb; }
    for (var i = 0; i < b.length && b[i] === 0; i++) out = zero + out;
    return out;
  }
  function baseXDec(s, alph) {
    s = s.trim();
    if (!s) return new Uint8Array(0);
    var base = BigInt(alph.length), zero = alph[0], n = 0n;
    for (var i = 0; i < s.length; i++) {
      var v = alph.indexOf(s[i]);
      if (v < 0) throw new Error("Invalid character '" + s[i] + "' for base-" + alph.length);
      n = n * base + BigInt(v);
    }
    var hx = n === 0n ? "" : n.toString(16);
    if (hx.length % 2) hx = "0" + hx;
    var lead = 0;
    while (lead < s.length && s[lead] === zero) lead++;
    var body = hx ? hex2b(hx) : new Uint8Array(0);
    var out = new Uint8Array(lead + body.length);
    out.set(body, lead);
    return out;
  }
  function b32enc(b) {
    var bits = "", out = "";
    for (var i = 0; i < b.length; i++) bits += ("00000000" + b[i].toString(2)).slice(-8);
    while (bits.length % 5) bits += "0";
    for (var j = 0; j < bits.length; j += 5) out += B32[parseInt(bits.slice(j, j + 5), 2)];
    while (out.length % 8) out += "=";
    return out;
  }
  function b32dec(s) {
    var c = s.trim().replace(/\s+/g, "").toUpperCase().replace(/=+$/, ""), bits = "", out = [];
    for (var i = 0; i < c.length; i++) {
      var idx = B32.indexOf(c[i]);
      if (idx < 0) throw new Error("Invalid Base32 character: " + c[i]);
      bits += ("00000" + idx.toString(2)).slice(-5);
    }
    for (var j = 0; j + 8 <= bits.length; j += 8) out.push(parseInt(bits.slice(j, j + 8), 2));
    return new Uint8Array(out);
  }
  function b45enc(b) {
    var out = "";
    for (var i = 0; i < b.length; i += 2) {
      if (i + 1 < b.length) {
        var x = b[i] * 256 + b[i + 1];
        var e = Math.floor(x / 2025), r = x % 2025;
        out += B45[r % 45] + B45[Math.floor(r / 45)] + B45[e];
      } else {
        out += B45[b[i] % 45] + B45[Math.floor(b[i] / 45)];
      }
    }
    return out;
  }
  function b45dec(s) {
    s = s.trim();
    if (s.length % 3 === 1) throw new Error("Invalid Base45 length.");
    var out = [];
    for (var i = 0; i < s.length; i += 3) {
      var a = B45.indexOf(s[i]), b = B45.indexOf(s[i + 1]);
      if (a < 0 || b < 0) throw new Error("Invalid Base45 char.");
      if (i + 2 < s.length) {
        var c = B45.indexOf(s[i + 2]);
        if (c < 0) throw new Error("Invalid Base45 char.");
        var x = a + b * 45 + c * 2025;
        if (x > 65535) throw new Error("Base45 overflow.");
        out.push(x >> 8, x & 255);
      } else {
        var y = a + b * 45;
        if (y > 255) throw new Error("Base45 byte overflow.");
        out.push(y);
      }
    }
    return new Uint8Array(out);
  }
  function a85enc(b) {
    var out = "<~";
    for (var i = 0; i < b.length; i += 4) {
      var rem = Math.min(4, b.length - i), n = 0;
      for (var j = 0; j < 4; j++) n = n * 256 + (j < rem ? b[i + j] : 0);
      if (rem === 4 && n === 0) { out += "z"; continue; }
      var ch = new Array(5);
      for (var k = 4; k >= 0; k--) { ch[k] = String.fromCharCode((n % 85) + 33); n = Math.floor(n / 85); }
      out += ch.slice(0, rem + 1).join("");
    }
    return out + "~>";
  }
  function a85dec(s) {
    var c = s.trim().replace(/^<~/, "").replace(/~>$/, "").replace(/\s+/g, "");
    var out = [], grp = [];
    for (var i = 0; i < c.length; i++) {
      if (c[i] === "z" && !grp.length) { out.push(0, 0, 0, 0); continue; }
      var v = c.charCodeAt(i) - 33;
      if (v < 0 || v > 84) throw new Error("Invalid Ascii85 char: " + c[i]);
      grp.push(v);
      if (grp.length === 5) {
        var n = 0;
        for (var j = 0; j < 5; j++) n = n * 85 + grp[j];
        if (n > 4294967295) throw new Error("Ascii85 overflow.");
        out.push((n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255);
        grp = [];
      }
    }
    if (grp.length) {
      if (grp.length === 1) throw new Error("Invalid trailing Ascii85 chunk.");
      var pad = 5 - grp.length;
      while (grp.length < 5) grp.push(84);
      var m = 0;
      for (var k = 0; k < 5; k++) m = m * 85 + grp[k];
      for (var p = 0; p < 4 - pad; p++) out.push((m >>> (24 - 8 * p)) & 255);
    }
    return new Uint8Array(out);
  }

  /* ---------- Pure-JS Hashes (offline file:// guaranteed) ---------- */
  var MD5K = [];
  for (var mi = 0; mi < 64; mi++) MD5K[mi] = Math.floor(Math.abs(Math.sin(mi + 1)) * 4294967296) >>> 0;
  var MD5S = [7,12,17,22,5,9,14,20,4,11,16,23,6,10,15,21];
  function md5Hex(bytes) {
    var bl = bytes.length * 8, padLen = ((bytes.length + 8) >> 6) * 64 + 64;
    var buf = new Uint8Array(padLen);
    buf.set(bytes); buf[bytes.length] = 0x80;
    var dv = new DataView(buf.buffer);
    dv.setUint32(padLen - 8, bl >>> 0, true);
    dv.setUint32(padLen - 4, Math.floor(bl / 4294967296) >>> 0, true);
    var h0 = 0x67452301, h1 = 0xefcdab89, h2 = 0x98badcfe, h3 = 0x10325476;
    for (var o = 0; o < padLen; o += 64) {
      var w = new Uint32Array(16);
      for (var j = 0; j < 16; j++) w[j] = dv.getUint32(o + j * 4, true);
      var a = h0, b = h1, c = h2, d = h3;
      for (var i = 0; i < 64; i++) {
        var f, g;
        if (i < 16) { f = (b & c) | (~b & d); g = i; }
        else if (i < 32) { f = (d & b) | (~d & c); g = (5 * i + 1) % 16; }
        else if (i < 48) { f = b ^ c ^ d; g = (3 * i + 5) % 16; }
        else { f = c ^ (b | ~d); g = (7 * i) % 16; }
        var t = (a + f + MD5K[i] + w[g]) >>> 0;
        a = d; d = c; c = b; b = (b + rl(t, MD5S[(i >> 4) * 4 + (i & 3)])) >>> 0;
      }
      h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
    }
    var out = new Uint8Array(16), odv = new DataView(out.buffer);
    odv.setUint32(0, h0, true); odv.setUint32(4, h1, true); odv.setUint32(8, h2, true); odv.setUint32(12, h3, true);
    return b2hex(out);
  }
  function sha1Hex(bytes) {
    var bl = bytes.length * 8, padLen = ((bytes.length + 8) >> 6) * 64 + 64;
    var buf = new Uint8Array(padLen);
    buf.set(bytes); buf[bytes.length] = 0x80;
    var dv = new DataView(buf.buffer);
    dv.setUint32(padLen - 8, Math.floor(bl / 4294967296) >>> 0, false);
    dv.setUint32(padLen - 4, bl >>> 0, false);
    var h0 = 0x67452301, h1 = 0xefcdab89, h2 = 0x98badcfe, h3 = 0x10325476, h4 = 0xc3d2e1f0;
    var w = new Uint32Array(80);
    for (var o = 0; o < padLen; o += 64) {
      for (var j = 0; j < 16; j++) w[j] = dv.getUint32(o + j * 4, false);
      for (var k = 16; k < 80; k++) w[k] = rl(w[k-3] ^ w[k-8] ^ w[k-14] ^ w[k-16], 1);
      var a = h0, b = h1, c = h2, d = h3, e = h4;
      for (var i = 0; i < 80; i++) {
        var f, K;
        if (i < 20) { f = (b & c) | (~b & d); K = 0x5a827999; }
        else if (i < 40) { f = b ^ c ^ d; K = 0x6ed9eba1; }
        else if (i < 60) { f = (b & c) | (b & d) | (c & d); K = 0x8f1bbcdc; }
        else { f = b ^ c ^ d; K = 0xca62c1d6; }
        var t = (rl(a, 5) + f + e + K + w[i]) >>> 0;
        e = d; d = c; c = rl(b, 30); b = a; a = t;
      }
      h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0; h4 = (h4 + e) >>> 0;
    }
    return [h0,h1,h2,h3,h4].map(function (v) { return ("00000000" + v.toString(16)).slice(-8); }).join("");
  }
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
  function sha256Bytes(bytes) {
    var bl = bytes.length * 8, padLen = ((bytes.length + 8) >> 6) * 64 + 64;
    var buf = new Uint8Array(padLen);
    buf.set(bytes); buf[bytes.length] = 0x80;
    var dv = new DataView(buf.buffer);
    dv.setUint32(padLen - 8, Math.floor(bl / 4294967296) >>> 0, false);
    dv.setUint32(padLen - 4, bl >>> 0, false);
    var H = S256H.slice(), w = new Uint32Array(64);
    for (var o = 0; o < padLen; o += 64) {
      for (var j = 0; j < 16; j++) w[j] = dv.getUint32(o + j * 4, false);
      for (var k = 16; k < 64; k++) {
        var s0 = rr(w[k-15], 7) ^ rr(w[k-15], 18) ^ (w[k-15] >>> 3);
        var s1 = rr(w[k-2], 17) ^ rr(w[k-2], 19) ^ (w[k-2] >>> 10);
        w[k] = (w[k-16] + s0 + w[k-7] + s1) >>> 0;
      }
      var a=H[0],b=H[1],c=H[2],d=H[3],e=H[4],f=H[5],g=H[6],h=H[7];
      for (var i = 0; i < 64; i++) {
        var S1 = rr(e, 6) ^ rr(e, 11) ^ rr(e, 25);
        var ch = (e & f) ^ (~e & g);
        var t1 = (h + S1 + ch + S256K[i] + w[i]) >>> 0;
        var S0 = rr(a, 2) ^ rr(a, 13) ^ rr(a, 22);
        var mj = (a & b) ^ (a & c) ^ (b & c);
        var t2 = (S0 + mj) >>> 0;
        h=g; g=f; f=e; e=(d+t1)>>>0; d=c; c=b; b=a; a=(t1+t2)>>>0;
      }
      H[0]=(H[0]+a)>>>0;H[1]=(H[1]+b)>>>0;H[2]=(H[2]+c)>>>0;H[3]=(H[3]+d)>>>0;
      H[4]=(H[4]+e)>>>0;H[5]=(H[5]+f)>>>0;H[6]=(H[6]+g)>>>0;H[7]=(H[7]+h)>>>0;
    }
    var out = new Uint8Array(32), odv = new DataView(out.buffer);
    for (var idx = 0; idx < 8; idx++) odv.setUint32(idx * 4, H[idx], false);
    return out;
  }
  function hmacSha256Hex(keyB, msgB) {
    if (keyB.length > 64) keyB = sha256Bytes(keyB);
    var ip = new Uint8Array(64 + msgB.length), op = new Uint8Array(96);
    for (var i = 0; i < 64; i++) { var kb = keyB[i] || 0; ip[i] = kb ^ 0x36; op[i] = kb ^ 0x5c; }
    ip.set(msgB, 64);
    op.set(sha256Bytes(ip), 64);
    return b2hex(sha256Bytes(op));
  }
  var CRCT = new Uint32Array(256);
  for (var ci = 0; ci < 256; ci++) {
    var cv = ci;
    for (var cj = 0; cj < 8; cj++) cv = (cv & 1) ? (0xedb88320 ^ (cv >>> 1)) : (cv >>> 1);
    CRCT[ci] = cv >>> 0;
  }
  function crc32Hex(b) {
    var c = 0xffffffff;
    for (var i = 0; i < b.length; i++) c = CRCT[(c ^ b[i]) & 255] ^ (c >>> 8);
    return ("00000000" + ((c ^ 0xffffffff) >>> 0).toString(16)).slice(-8);
  }
  function gcdBI(a, b) {
    a = a < 0n ? -a : a; b = b < 0n ? -b : b;
    while (b !== 0n) { var t = a % b; a = b; b = t; }
    return a;
  }
  function modInvBI(a, m) {
    var m0 = m, x0 = 0n, x1 = 1n;
    a = ((a % m) + m) % m;
    if (gcdBI(a, m) !== 1n) throw new Error("No modular inverse (gcd != 1).");
    while (a > 1n) { var q = a / m, t = m; m = a % m; a = t; t = x0; x0 = x1 - q * x0; x1 = t; }
    return ((x1 % m0) + m0) % m0;
  }
  function modPowBI(base, exp, mod) {
    if (mod === 1n) return 0n;
    var r = 1n; base = ((base % mod) + mod) % mod;
    while (exp > 0n) { if (exp & 1n) r = (r * base) % mod; exp >>= 1n; base = (base * base) % mod; }
    return r;
  }
  function railEnc(s, rails) {
    rails = Math.max(2, Math.min(20, rails | 0));
    var rows = []; for (var i = 0; i < rails; i++) rows.push("");
    var r = 0, dir = 1;
    for (var j = 0; j < s.length; j++) {
      rows[r] += s[j];
      if (r === 0) dir = 1; else if (r === rails - 1) dir = -1;
      r += dir;
    }
    return rows.join("");
  }
  function railDec(s, rails) {
    rails = Math.max(2, Math.min(20, rails | 0));
    var n = s.length, pat = new Array(n), cnt = new Array(rails).fill(0), r = 0, dir = 1;
    for (var i = 0; i < n; i++) {
      pat[i] = r; cnt[r]++;
      if (r === 0) dir = 1; else if (r === rails - 1) dir = -1;
      r += dir;
    }
    var rows = [], pos = 0;
    for (var k = 0; k < rails; k++) { rows.push(s.slice(pos, pos + cnt[k]).split("")); pos += cnt[k]; }
    var out = "";
    for (var j = 0; j < n; j++) out += rows[pat[j]].shift();
    return out;
  }
  function parseKeyBytes(k) {
    k = (k || "").trim();
    if (!k) throw new Error("Key is required.");
    return /^0x[0-9a-fA-F]+$/.test(k) ? hex2b(k) : toB(k);
  }
  function scoreEng(b) {
    var s = 0, txt = "";
    for (var i = 0; i < b.length; i++) {
      var c = b[i];
      if (c >= 32 && c <= 126) {
        s += 2;
        if ("etaoinshrdluETAOINSHRD L U_0123456789{}".indexOf(String.fromCharCode(c)) >= 0) s += 3;
      } else if (c === 10 || c === 13 || c === 9) s += 1;
      else s -= 8;
      txt += (c >= 32 && c <= 126) ? String.fromCharCode(c) : ".";
    }
    if (/(?:flag|ctf|bs|htb|thm)\{/i.test(txt)) s += 250;
    return { s: s, txt: txt };
  }
  function ipToU32(ip) {
    var p = ip.trim().split(".");
    if (p.length !== 4) throw new Error("Invalid IPv4.");
    var v = 0;
    for (var i = 0; i < 4; i++) {
      var n = Number(p[i]);
      if (!/^\d+$/.test(p[i]) || n < 0 || n > 255) throw new Error("Invalid IPv4 octet: " + p[i]);
      v = ((v << 8) | n) >>> 0;
    }
    return v;
  }
  function u32ToIp(v) { return [(v>>>24)&255,(v>>>16)&255,(v>>>8)&255,v&255].join("."); }

  var MAGIC = [
    ["89504E470D0A1A0A","PNG image"],["FFD8FFE0","JPEG (JFIF)"],["FFD8FFE1","JPEG (EXIF)"],["FFD8FF","JPEG image"],
    ["474946383961","GIF89a"],["474946383761","GIF87a"],["25504446","PDF document"],
    ["504B0304","ZIP / DOCX / XLSX / JAR / APK"],["504B0506","ZIP (empty archive)"],
    ["1F8B08","GZIP compressed"],["425A68","BZIP2 compressed"],["FD377A585A00","XZ compressed"],
    ["377ABCAF271C","7-Zip archive"],["526172211A070100","RAR5 archive"],["526172211A0700","RAR4 archive"],
    ["7F454C46","ELF binary (Linux)"],["4D5A","PE / EXE / DLL (Windows)"],["CAFEBABE","Java Class / Mach-O Fat"],
    ["0061736D","WebAssembly (WASM)"],["53514C69746520666F726D6174","SQLite3 database"],
    ["D4C3B2A1","PCAP (little-endian)"],["A1B2C3D4","PCAP (big-endian)"],["0A0D0D0A","PCAPNG capture"],
    ["49492A00","TIFF (LE)"],["4D4D002A","TIFF (BE)"],["424D","BMP image"],
    ["52494646","RIFF (WAV / AVI / WEBP)"],["494433","MP3 (ID3)"],["4F676753","OGG media"],
    ["664C6143","FLAC audio"],["2321","Shebang script (#!)"],["3C3F786D6C","XML document"]
  ];

  /* ---------- 86 Distinct Working Tools ---------- */
  var TOOLS = [
    /* ENCODINGS (16) */
    { id:"b64e", cat:"ENCODINGS", name:"Base64 Encode", desc:"UTF-8 text to standard Base64.", fn:function(s){return b64encB(toB(s));} },
    { id:"b64d", cat:"ENCODINGS", name:"Base64 Decode", desc:"Standard Base64 to UTF-8 text.", fn:function(s){return toS(b64decB(s));} },
    { id:"b64ue", cat:"ENCODINGS", name:"Base64URL Encode", desc:"URL-safe Base64 (no padding).", fn:function(s){return b64encB(toB(s)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");} },
    { id:"b64ud", cat:"ENCODINGS", name:"Base64URL Decode", desc:"URL-safe Base64 to UTF-8 text.", fn:function(s){return toS(b64decB(s));} },
    { id:"b32e", cat:"ENCODINGS", name:"Base32 Encode", desc:"RFC 4648 Base32 encode.", fn:function(s){return b32enc(toB(s));} },
    { id:"b32d", cat:"ENCODINGS", name:"Base32 Decode", desc:"RFC 4648 Base32 decode.", fn:function(s){return toS(b32dec(s));} },
    { id:"b58e", cat:"ENCODINGS", name:"Base58 Encode", desc:"Bitcoin Base58 encode.", fn:function(s){return baseXEnc(toB(s),B58);} },
    { id:"b58d", cat:"ENCODINGS", name:"Base58 Decode", desc:"Bitcoin Base58 decode.", fn:function(s){return toS(baseXDec(s,B58));} },
    { id:"b62e", cat:"ENCODINGS", name:"Base62 Encode", desc:"Alphanumeric Base62 encode.", fn:function(s){return baseXEnc(toB(s),B62);} },
    { id:"b62d", cat:"ENCODINGS", name:"Base62 Decode", desc:"Alphanumeric Base62 decode.", fn:function(s){return toS(baseXDec(s,B62));} },
    { id:"b45e", cat:"ENCODINGS", name:"Base45 Encode", desc:"RFC 9285 Base45 (QR) encode.", fn:function(s){return b45enc(toB(s));} },
    { id:"b45d", cat:"ENCODINGS", name:"Base45 Decode", desc:"RFC 9285 Base45 decode.", fn:function(s){return toS(b45dec(s));} },
    { id:"a85e", cat:"ENCODINGS", name:"Ascii85 Encode", desc:"Base85 / Adobe Ascii85 encode.", fn:function(s){return a85enc(toB(s));} },
    { id:"a85d", cat:"ENCODINGS", name:"Ascii85 Decode", desc:"Base85 / Adobe Ascii85 decode.", fn:function(s){return toS(a85dec(s));} },
    { id:"hexe", cat:"ENCODINGS", name:"Hex Encode", desc:"UTF-8 to hex (optional key delimiter).", keyLabel:"Delimiter (optional, e.g. space or :)", fn:function(s,k){return b2hex(toB(s), k || "");} },
    { id:"hexd", cat:"ENCODINGS", name:"Hex Decode", desc:"Hex pairs (ignores 0x, spaces, colons) to text.", fn:function(s){return toS(hex2b(s));} },

    /* WEB / ESCAPES (16) */
    { id:"bine", cat:"WEB / ESCAPES", name:"Binary (8-bit) Encode", desc:"Text to 8-bit binary bytes.", fn:function(s){return Array.from(toB(s),function(b){return("00000000"+b.toString(2)).slice(-8);}).join(" ");} },
    { id:"bind", cat:"WEB / ESCAPES", name:"Binary (8-bit) Decode", desc:"8-bit binary stream to UTF-8 text.", fn:function(s){var f=s.replace(/[\s,_-]+/g,"");if(!f.length||f.length%8||!/^[01]+$/.test(f))throw new Error("Need multiples of 8 bits (0/1).");var u=new Uint8Array(f.length/8);for(var i=0;i<u.length;i++)u[i]=parseInt(f.substr(i*8,8),2);return toS(u);} },
    { id:"octe", cat:"WEB / ESCAPES", name:"Octal ASCII Encode", desc:"Bytes to 3-digit octal.", fn:function(s){return Array.from(toB(s),function(b){return("000"+b.toString(8)).slice(-3);}).join(" ");} },
    { id:"octd", cat:"WEB / ESCAPES", name:"Octal ASCII Decode", desc:"Space-separated octal values to text.", fn:function(s){var t=s.trim().split(/[\s,]+/).filter(Boolean);return toS(new Uint8Array(t.map(function(x){var v=parseInt(x,8);if(isNaN(v)||v>255)throw new Error("Bad octal: "+x);return v;})));} },
    { id:"dece", cat:"WEB / ESCAPES", name:"Decimal ASCII Encode", desc:"Bytes to space-separated decimal.", fn:function(s){return Array.from(toB(s)).join(" ");} },
    { id:"decd", cat:"WEB / ESCAPES", name:"Decimal ASCII Decode", desc:"Decimal byte codes to UTF-8 text.", fn:function(s){var t=s.trim().split(/[\s,]+/).filter(Boolean);return toS(new Uint8Array(t.map(function(x){var v=parseInt(x,10);if(isNaN(v)||v<0||v>255)throw new Error("Bad decimal: "+x);return v;})));} },
    { id:"urle", cat:"WEB / ESCAPES", name:"URL Encode (Component)", desc:"encodeURIComponent escaping.", fn:function(s){return encodeURIComponent(s);} },
    { id:"urlf", cat:"WEB / ESCAPES", name:"URL Encode (All Bytes)", desc:"Percent-encode every UTF-8 byte.", fn:function(s){return Array.from(toB(s),function(b){return"%"+("0"+b.toString(16)).slice(-2).toUpperCase();}).join("");} },
    { id:"urld", cat:"WEB / ESCAPES", name:"URL Decode", desc:"Percent-decoding (+ as space).", fn:function(s){return decodeURIComponent(s.replace(/\+/g," "));} },
    { id:"htmle", cat:"WEB / ESCAPES", name:"HTML Entities Encode", desc:"Encode chars as &#xXX; hex entities.", fn:function(s){return Array.from(s,function(c){return"&#x"+c.codePointAt(0).toString(16)+";";}).join("");} },
    { id:"htmld", cat:"WEB / ESCAPES", name:"HTML Entities Decode", desc:"Pure-JS numeric & named entity decode.", fn:function(s){return s.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g,function(m,b){if(b[0]==="#"){var c=b[1]==="x"||b[1]==="X"?parseInt(b.slice(2),16):parseInt(b.slice(1),10);return isNaN(c)?m:String.fromCodePoint(c);}var k=b.toLowerCase();return HTML_MAP[k]||m;});} },
    { id:"unie", cat:"WEB / ESCAPES", name:"Unicode \\uXXXX Encode", desc:"Characters to JS \\uXXXX escapes.", fn:function(s){var o="";for(var i=0;i<s.length;i++)o+="\\u"+("0000"+s.charCodeAt(i).toString(16)).slice(-4);return o;} },
    { id:"unid", cat:"WEB / ESCAPES", name:"Unicode \\uXXXX Decode", desc:"Decode \\uXXXX and \\u{...} escapes.", fn:function(s){return s.replace(/\\u\{([0-9a-fA-F]+)\}|\\u([0-9a-fA-F]{4})/g,function(_,a,b){return String.fromCodePoint(parseInt(a||b,16));});} },
    { id:"hxee", cat:"WEB / ESCAPES", name:"Hex Escape \\xXX Encode", desc:"UTF-8 bytes as \\xXX escapes.", fn:function(s){return Array.from(toB(s),function(b){return"\\x"+("0"+b.toString(16)).slice(-2);}).join("");} },
    { id:"hxed", cat:"WEB / ESCAPES", name:"Hex Escape \\xXX Decode", desc:"Decode \\xXX escape sequences.", fn:function(s){var m=s.match(/\\x[0-9a-fA-F]{2}/g);if(!m)return s;return s.replace(/((?:\\x[0-9a-fA-F]{2})+)/g,function(seq){var arr=seq.split("\\x").slice(1).map(function(h){return parseInt(h,16);});return toS(new Uint8Array(arr));});} },
    { id:"qpd", cat:"WEB / ESCAPES", name:"Quoted-Printable Decode", desc:"Decode MIME =XX & soft line wraps.", fn:function(s){var c=s.replace(/=\r?\n/g,""),bytes=[];for(var i=0;i<c.length;i++){if(c[i]==="="&&/^[0-9a-fA-F]{2}$/.test(c.substr(i+1,2))){bytes.push(parseInt(c.substr(i+1,2),16));i+=2;}else bytes.push(c.charCodeAt(i)&255);}return toS(new Uint8Array(bytes));} },

    /* CIPHERS (19) */
    { id:"rot13", cat:"CIPHERS", name:"ROT13", desc:"Classic 13-shift letter rotation.", fn:function(s){return rot(s,13);} },
    { id:"rot47", cat:"CIPHERS", name:"ROT47", desc:"ASCII 33..126 printable rotation.", fn:rot47 },
    { id:"rot5", cat:"CIPHERS", name:"ROT5 (Digits)", desc:"Rotate digits 0-9 by 5.", fn:rot5 },
    { id:"rot18", cat:"CIPHERS", name:"ROT18", desc:"ROT13 on letters + ROT5 on digits.", fn:function(s){return rot5(rot(s,13));} },
    { id:"caes", cat:"CIPHERS", name:"Caesar Shift", desc:"Shift letters by custom key (e.g. -3 or 7).", keyLabel:"Shift (-25 to 25)", keyDef:"3", fn:function(s,k){return rot(s,parseInt(k,10)||0);} },
    { id:"caesb", cat:"CIPHERS", name:"Caesar Brute-Force", desc:"Print all 25 letter shifts.", fn:function(s){var o=[];for(var n=1;n<26;n++)o.push("+"+("0"+n).slice(-2)+": "+rot(s,n));return o.join("\n");} },
    { id:"atb", cat:"CIPHERS", name:"Atbash Cipher", desc:"Mirror A↔Z and a↔z.", fn:function(s){return s.replace(/[a-zA-Z]/g,function(ch){var c=ch.charCodeAt(0);return String.fromCharCode(c>=97?219-c:155-c);});} },
    { id:"vige", cat:"CIPHERS", name:"Vigenere Encrypt", desc:"Encrypt with alphabetic key.", keyLabel:"Key (letters)", keyDef:"KEY", fn:function(s,k){var ky=(k||"").toLowerCase().replace(/[^a-z]/g,"");if(!ky)throw new Error("Enter letters key.");var ki=0;return s.replace(/[a-zA-Z]/g,function(ch){var sh=ky.charCodeAt(ki++%ky.length)-97;return rot(ch,sh);});} },
    { id:"vigd", cat:"CIPHERS", name:"Vigenere Decrypt", desc:"Decrypt with alphabetic key.", keyLabel:"Key (letters)", keyDef:"KEY", fn:function(s,k){var ky=(k||"").toLowerCase().replace(/[^a-z]/g,"");if(!ky)throw new Error("Enter letters key.");var ki=0;return s.replace(/[a-zA-Z]/g,function(ch){var sh=ky.charCodeAt(ki++%ky.length)-97;return rot(ch,-sh);});} },
    { id:"rfen", cat:"CIPHERS", name:"Rail Fence Encrypt", desc:"Zig-zag transposition encrypt.", keyLabel:"Rails (2-20)", keyDef:"3", fn:function(s,k){return railEnc(s,parseInt(k,10)||3);} },
    { id:"rfde", cat:"CIPHERS", name:"Rail Fence Decrypt", desc:"Zig-zag transposition decrypt.", keyLabel:"Rails (2-20)", keyDef:"3", fn:function(s,k){return railDec(s,parseInt(k,10)||3);} },
    { id:"affe", cat:"CIPHERS", name:"Affine Encrypt", desc:"(a*x + b) mod 26. Key format: a,b", keyLabel:"Key (a,b)", keyDef:"5,8", fn:function(s,k){var p=(k||"5,8").split(","),a=parseInt(p[0],10),b=parseInt(p[1],10);if(gcdBI(BigInt(a),26n)!==1n)throw new Error("a must be coprime with 26.");return s.replace(/[a-zA-Z]/g,function(ch){var c=ch.charCodeAt(0),bs=c>=97?97:65;return String.fromCharCode((((a*(c-bs)+b)%26)+26)%26+bs);});} },
    { id:"affd", cat:"CIPHERS", name:"Affine Decrypt", desc:"a^-1*(y - b) mod 26. Key format: a,b", keyLabel:"Key (a,b)", keyDef:"5,8", fn:function(s,k){var p=(k||"5,8").split(","),a=parseInt(p[0],10),b=parseInt(p[1],10),ai=Number(modInvBI(BigInt(a),26n));return s.replace(/[a-zA-Z]/g,function(ch){var c=ch.charCodeAt(0),bs=c>=97?97:65;return String.fromCharCode((((ai*(c-bs-b))%26)+26)%26+bs);});} },
    { id:"bace", cat:"CIPHERS", name:"Baconian Encode", desc:"26-letter A/B 5-bit cipher.", fn:function(s){return s.toUpperCase().replace(/[^A-Z]/g,"").split("").map(function(c){return("00000"+(c.charCodeAt(0)-65).toString(2)).slice(-5).replace(/0/g,"A").replace(/1/g,"B");}).join(" ");} },
    { id:"bacd", cat:"CIPHERS", name:"Baconian Decode", desc:"A/B (or 0/1) 5-bit groups to letters.", fn:function(s){var c=s.toUpperCase().replace(/[^AB01]/g,"").replace(/0/g,"A").replace(/1/g,"B");var o="";for(var i=0;i+5<=c.length;i+=5){var n=parseInt(c.substr(i,5).replace(/A/g,"0").replace(/B/g,"1"),2);o+=n<26?String.fromCharCode(65+n):"?";}return o;} },
    { id:"morse", cat:"CIPHERS", name:"Morse Encode", desc:"Text to Morse (words split by /).", fn:function(s){return s.toUpperCase().split("").map(function(c){return c===" "?"/":(MORSE_R[c]||"");}).filter(Boolean).join(" ");} },
    { id:"morsd", cat:"CIPHERS", name:"Morse Decode", desc:"Morse code (space-separated) to text.", fn:function(s){return s.trim().split(/\s+/).map(function(t){return(t==="/"||t==="|")?" ":(MORSE[t]||"?");}).join("");} },
    { id:"a1ze", cat:"CIPHERS", name:"A1Z26 Encode", desc:"Letters to 1..26 numbers.", fn:function(s){return s.toUpperCase().split("").map(function(c){var n=c.charCodeAt(0);return(n>=65&&n<=90)?(n-64):(c===" "?"/":"");}).filter(Boolean).join(" ");} },
    { id:"a1zd", cat:"CIPHERS", name:"A1Z26 Decode", desc:"1..26 numbers to letters.", fn:function(s){return s.trim().split(/[\s,\-]+/).map(function(t){if(t==="/")return" ";var n=parseInt(t,10);return(n>=1&&n<=26)?String.fromCharCode(64+n):t;}).join("");} },

    /* CRYPTO / HASH (14) */
    { id:"xor", cat:"CRYPTO / HASH", name:"XOR Repeating-Key", desc:"XOR input (raw or hex if prefix hex:) with key (text or 0x..).", keyLabel:"Key (text or 0xhex)", keyDef:"key", fn:function(s,k){var kb=parseKeyBytes(k),ib=/^hex:/i.test(s)?hex2b(s.slice(4)):toB(s),o=new Uint8Array(ib.length);for(var i=0;i<ib.length;i++)o[i]=ib[i]^kb[i%kb.length];return"HEX : "+b2hex(o)+"\nTEXT: "+toS(o);} },
    { id:"xorb", cat:"CRYPTO / HASH", name:"Single-Byte XOR Brute", desc:"Scores all 256 byte keys (accepts hex or text).", fn:function(s){var ib=/^[0-9a-fA-F\s:]+$/.test(s.trim())&&s.replace(/[\s:]/g,"").length%2===0?hex2b(s):toB(s),res=[];for(var k=0;k<256;k++){var o=new Uint8Array(ib.length);for(var i=0;i<ib.length;i++)o[i]=ib[i]^k;var sc=scoreEng(o);res.push({k:k,sc:sc.s,t:sc.txt});}res.sort(function(a,b){return b.sc-a.sc;});return res.slice(0,12).map(function(r){return"0x"+("0"+r.k.toString(16)).slice(-2)+" ("+r.k+") [score "+r.sc+"]: "+r.t;}).join("\n");} },
    { id:"hid", cat:"CRYPTO / HASH", name:"Hash Identifier", desc:"Identify hash format by length & prefix.", fn:function(s){var h=s.trim(),out=[];if(/^\$2[aby]\$\d\d\$/.test(h))out.push("bcrypt");if(/^\$argon2/.test(h))out.push("Argon2");if(/^\$6\$/.test(h))out.push("SHA-512 crypt");if(/^\$5\$/.test(h))out.push("SHA-256 crypt");if(/^\$1\$/.test(h))out.push("MD5 crypt");if(/^[0-9a-fA-F]+$/.test(h)){var L=h.length;if(L===8)out.push("CRC32 / Adler-32 / FNV-1a / DJB2");if(L===32)out.push("MD5 / NTLM / MD4");if(L===40)out.push("SHA-1 / RIPEMD-160");if(L===56)out.push("SHA-224");if(L===64)out.push("SHA-256 / SHA3-256 / BLAKE2s");if(L===96)out.push("SHA-384");if(L===128)out.push("SHA-512 / Whirlpool / SHA3-512");}return out.length?("Length: "+h.length+"\nMatches: "+out.join(", ")):"No common hash signature matched (len "+h.length+").";} },
    { id:"md5", cat:"CRYPTO / HASH", name:"MD5 Hash", desc:"Pure-JS RFC 1321 MD5 (offline).", fn:function(s){return md5Hex(toB(s));} },
    { id:"sha1", cat:"CRYPTO / HASH", name:"SHA-1 Hash", desc:"Pure-JS FIPS 180-4 SHA-1 (offline).", fn:function(s){return sha1Hex(toB(s));} },
    { id:"sha256", cat:"CRYPTO / HASH", name:"SHA-256 Hash", desc:"Pure-JS FIPS 180-4 SHA-256 (offline).", fn:function(s){return b2hex(sha256Bytes(toB(s)));} },
    { id:"hmac256", cat:"CRYPTO / HASH", name:"HMAC-SHA256", desc:"Pure-JS RFC 2104 HMAC-SHA256.", keyLabel:"Secret Key", keyDef:"secret", fn:function(s,k){return hmacSha256Hex(toB(k||""),toB(s));} },
    { id:"crc32", cat:"CRYPTO / HASH", name:"CRC32 Checksum", desc:"IEEE 802.3 CRC32 (hex + unsigned int).", fn:function(s){var h=crc32Hex(toB(s));return"HEX: "+h+"\nDEC: "+parseInt(h,16);} },
    { id:"adler", cat:"CRYPTO / HASH", name:"Adler-32 Checksum", desc:"Zlib Adler-32 rolling checksum.", fn:function(s){var b=toB(s),a=1,c=0;for(var i=0;i<b.length;i++){a=(a+b[i])%65521;c=(c+a)%65521;}return("00000000"+(((c<<16)|a)>>>0).toString(16)).slice(-8);} },
    { id:"fnv1a", cat:"CRYPTO / HASH", name:"FNV-1a (32-bit)", desc:"FNV-1a non-crypto hash.", fn:function(s){var b=toB(s),h=0x811c9dc5;for(var i=0;i<b.length;i++){h^=b[i];h=Math.imul(h,0x01000193)>>>0;}return("00000000"+h.toString(16)).slice(-8);} },
    { id:"djb2", cat:"CRYPTO / HASH", name:"DJB2 (32-bit)", desc:"Bernstein DJB2 string hash.", fn:function(s){var b=toB(s),h=5381;for(var i=0;i<b.length;i++)h=(((h<<5)+h)+b[i])>>>0;return("00000000"+h.toString(16)).slice(-8);} },
    { id:"jwt", cat:"CRYPTO / HASH", name:"JWT Decoder & Inspector", desc:"Decode header/payload & flag risks.", fn:function(s){var p=s.trim().split(".");if(p.length<2)throw new Error("Need header.payload[.sig]");var hdr=JSON.parse(toS(b64decB(p[0]))),pay=JSON.parse(toS(b64decB(p[1]))),w=[];if(String(hdr.alg).toLowerCase()==="none")w.push("ALERT: alg=none bypass risk!");if(pay.exp)w.push("exp: "+new Date(pay.exp*1000).toISOString());if(pay.iat)w.push("iat: "+new Date(pay.iat*1000).toISOString());return"HEADER:\n"+JSON.stringify(hdr,null,2)+"\n\nPAYLOAD:\n"+JSON.stringify(pay,null,2)+(w.length?"\n\nNOTES:\n- "+w.join("\n- "):"")+"\n\nSIGNATURE: "+(p[2]||"(empty)");} },
    { id:"rsa", cat:"CRYPTO / HASH", name:"RSA Quick Calculator", desc:"Lines: p=, q=, n=, e=, c= or m= (BigInt).", fn:function(s){var v={};s.split(/\r?\n/).forEach(function(ln){var m=ln.match(/^\s*([pqnedcm])\s*[:=]\s*([0-9a-fx]+)\s*$/i);if(m)v[m[1].toLowerCase()]=BigInt(m[2]);});if(v.p&&v.q&&!v.n)v.n=v.p*v.q;var phi=(v.p&&v.q)?(v.p-1n)*(v.q-1n):null,e=v.e||65537n;var out=[];if(v.n)out.push("n = "+v.n);if(phi){out.push("phi = "+phi);if(!v.d)v.d=modInvBI(e,phi);}if(v.d)out.push("d = "+v.d);if(v.c&&v.d&&v.n){var m=modPowBI(v.c,v.d,v.n),hx=m.toString(16);if(hx.length%2)hx="0"+hx;out.push("m = "+m+"\nm_hex = "+hx+"\nm_text = "+toS(hex2b(hx)));}else if(v.m&&v.n){out.push("c = "+modPowBI(v.m,e,v.n));}return out.length?out.join("\n"):"Provide lines like:\np=...\nq=...\ne=65537\nc=...";} },
    { id:"modinv", cat:"CRYPTO / HASH", name:"Modular Inverse & GCD", desc:"Input format: a,m (BigInt).", fn:function(s){var p=s.trim().split(/[\s,]+/);if(p.length<2)throw new Error("Input: a,m");var a=BigInt(p[0]),m=BigInt(p[1]),g=gcdBI(a,m);return"gcd("+a+", "+m+") = "+g+"\n"+(g===1n?"modinv = "+modInvBI(a,m):"No modular inverse exists.");} },

    /* FORENSICS / NET (11) */
    { id:"magic", cat:"FORENSICS / NET", name:"Magic Bytes / Signature ID", desc:"Paste starting hex bytes of a file.", fn:function(s){var h=s.replace(/[^0-9a-fA-F]/g,"").toUpperCase();if(h.length<4)throw new Error("Paste at least 2 bytes of hex.");var hits=MAGIC.filter(function(m){return h.indexOf(m[0])===0;});return hits.length?hits.map(function(m){return m[0]+"  ->  "+m[1];}).join("\n"):"Unknown header: "+h.slice(0,24);} },
    { id:"strings", cat:"FORENSICS / NET", name:"Strings Extractor", desc:"Extract printable ASCII sequences.", keyLabel:"Min length", keyDef:"4", fn:function(s,k){var mn=Math.max(2,parseInt(k,10)||4),src=/^[0-9a-fA-F\s:]+$/.test(s.trim())&&s.replace(/[\s:]/g,"").length>=8?toS(hex2b(s)):s,rx=new RegExp("[ -~]{"+mn+",}","g"),m=src.match(rx)||[];return m.length?m.join("\n"):"No printable strings found.";} },
    { id:"hdv", cat:"FORENSICS / NET", name:"Hexdump Viewer", desc:"Offset | Hex | ASCII view.", fn:function(s){var b=toB(s),o=[];for(var i=0;i<b.length;i+=16){var sl=b.slice(i,i+16),hx="",as="";for(var j=0;j<16;j++){hx+=(j<sl.length?("0"+sl[j].toString(16)).slice(-2):"  ")+(j===7?"  ":" ");if(j<sl.length)as+=(sl[j]>=32&&sl[j]<=126)?String.fromCharCode(sl[j]):".";}o.push(("00000000"+i.toString(16)).slice(-8)+"  "+hx+" |"+as+"|");}return o.join("\n");} },
    { id:"hdp", cat:"FORENSICS / NET", name:"Hexdump Parser", desc:"Strip offsets & ASCII column back to hex.", fn:function(s){var o=[];s.split(/\r?\n/).forEach(function(ln){var t=ln.replace(/^\s*[0-9a-fA-F]{4,10}:?\s+/,"").replace(/\s*\|.*\|?\s*$/,"").replace(/\s+  .*$/,"");var m=t.match(/\b[0-9a-fA-F]{2}\b/g);if(m)o.push(m.join(""));});return o.join("");} },
    { id:"endian", cat:"FORENSICS / NET", name:"Endianness Byte Swapper", desc:"Reverse byte order of a hex string.", fn:function(s){var h=s.replace(/0x/gi,"").replace(/[\s:]/g,"");if(h.length%2)h="0"+h;var bytes=h.match(/.{2}/g)||[];return bytes.reverse().join("");} },
    { id:"nbase", cat:"FORENSICS / NET", name:"Number Base Converter", desc:"Auto-detect 0x / 0b / 0o / dec (BigInt).", fn:function(s){var c=s.trim();if(!c)throw new Error("Enter a number.");var n=BigInt(c);return"BIN: 0b"+n.toString(2)+"\nOCT: 0o"+n.toString(8)+"\nDEC: "+n.toString(10)+"\nHEX: 0x"+n.toString(16).toUpperCase();} },
    { id:"bitw", cat:"FORENSICS / NET", name:"Bitwise Ops", desc:"Input: A B (dec or 0x/0b). Optional key: op.", fn:function(s){var p=s.trim().split(/[\s,]+/);if(p.length<2)throw new Error("Enter two ints (e.g. 0x5a 0x3c).");var a=BigInt(p[0]),b=BigInt(p[1]);return["AND: "+(a&b)+" (0x"+(a&b).toString(16)+")","OR : "+(a|b)+" (0x"+(a|b).toString(16)+")","XOR: "+(a^b)+" (0x"+(a^b).toString(16)+")","SHL: "+(a<<b)+" (0x"+(a<<b).toString(16)+")","SHR: "+(a>>b)+" (0x"+(a>>b).toString(16)+")"].join("\n");} },
    { id:"cidr", cat:"FORENSICS / NET", name:"IPv4 CIDR Subnet Calc", desc:"e.g. 192.168.10.5/24", fn:function(s){var p=s.trim().split("/");if(p.length!==2)throw new Error("Format: a.b.c.d/prefix");var ip=ipToU32(p[0]),pr=parseInt(p[1],10);if(isNaN(pr)||pr<0||pr>32)throw new Error("Prefix 0..32.");var mask=pr===0?0:(0xffffffff<<(32-pr))>>>0,net=(ip&mask)>>>0,bc=(net|(~mask>>>0))>>>0,tot=Math.pow(2,32-pr),us=pr>=31?tot:tot-2;return["Network  : "+u32ToIp(net)+"/"+pr,"Netmask  : "+u32ToIp(mask),"Wildcard : "+u32ToIp(~mask>>>0),"Broadcast: "+u32ToIp(bc),"First    : "+u32ToIp(pr>=31?net:(net+1)>>>0),"Last     : "+u32ToIp(pr>=31?bc:(bc-1)>>>0),"Total IPs: "+tot,"Usable   : "+us].join("\n");} },
    { id:"ipfmt", cat:"FORENSICS / NET", name:"IPv4 to Dec / Hex / Bin", desc:"Convert dotted IPv4 address.", fn:function(s){var v=ipToU32(s);return["DEC: "+v,"HEX: 0x"+("00000000"+v.toString(16)).slice(-8),"BIN: "+("00000000000000000000000000000000"+v.toString(2)).slice(-32).replace(/(.{8})/g,"$1 ").trim(),"OCT: "+s.trim().split(".").map(function(o){return"0"+Number(o).toString(8);}).join(".")].join("\n");} },
    { id:"mac", cat:"FORENSICS / NET", name:"MAC Address Formatter", desc:"Normalize colon/dash/dot/raw MAC.", fn:function(s){var h=s.replace(/[^0-9a-fA-F]/g,"").toUpperCase();if(h.length!==12)throw new Error("Need 12 hex digits.");var p=h.match(/.{2}/g);return["Colon : "+p.join(":"),"Dash  : "+p.join("-"),"Cisco : "+h.match(/.{4}/g).join("."),"Raw   : "+h,"OUI   : "+p.slice(0,3).join(":")].join("\n");} },
    { id:"time", cat:"FORENSICS / NET", name:"Unix Timestamp Converter", desc:"Epoch (s or ms) or ISO date string.", fn:function(s){var c=s.trim(),d=/^-?\d+$/.test(c)?new Date(c.length>11?Number(c):Number(c)*1000):new Date(c);if(isNaN(d.getTime()))throw new Error("Invalid timestamp/date.");return["UTC  : "+d.toISOString(),"PKT  : "+new Date(d.getTime()+5*3600000).toISOString().replace("Z","+05:00"),"EPOCH: "+Math.floor(d.getTime()/1000),"MS   : "+d.getTime()].join("\n");} },

    /* TEXT / RECON (10) */
    { id:"ent", cat:"TEXT / RECON", name:"Shannon Entropy", desc:"Bits/byte randomness heuristic.", fn:function(s){var b=toB(s);if(!b.length)return"0.0000 bits/byte";var f={};for(var i=0;i<b.length;i++)f[b[i]]=(f[b[i]]||0)+1;var e=0;Object.keys(f).forEach(function(k){var p=f[k]/b.length;e-=p*Math.log2(p);});var note=e>7.2?"Likely encrypted / compressed / random":e>5.2?"Likely Base64 / encoded":e>3.5?"Normal text / code":"Very repetitive / low entropy";return"Entropy : "+e.toFixed(4)+" bits/byte\nBytes   : "+b.length+"\nUnique  : "+Object.keys(f).length+"\nVerdict : "+note;} },
    { id:"freq", cat:"TEXT / RECON", name:"Char Frequency + IoC", desc:"Letter counts & Index of Coincidence.", fn:function(s){var L=s.toUpperCase().replace(/[^A-Z]/g,"");if(!L.length)return"No A-Z letters.";var f={},sum=0;for(var i=0;i<L.length;i++)f[L[i]]=(f[L[i]]||0)+1;Object.keys(f).forEach(function(k){sum+=f[k]*(f[k]-1);});var ioc=L.length>1?sum/(L.length*(L.length-1)):0;var rows=Object.keys(f).sort(function(a,b){return f[b]-f[a];}).map(function(k){return k+": "+f[k]+" ("+(100*f[k]/L.length).toFixed(1)+"%)";});return"Letters: "+L.length+"\nIoC    : "+ioc.toFixed(5)+" (English ~0.0667, random ~0.0385)\n\n"+rows.join("\n");} },
    { id:"regex", cat:"TEXT / RECON", name:"Regex Matcher / Flag Scan", desc:"Custom regex in key (blank = flag pattern).", keyLabel:"Regex pattern (blank = flags)", keyDef:"", fn:function(s,k){var rx=new RegExp(k||"[A-Za-z0-9_]+\\{[^}\\s]{3,120}\\}","g"),m=s.match(rx)||[];return m.length?("Matches ("+m.length+"):\n"+m.join("\n")):"No matches.";} },
    { id:"urlp", cat:"TEXT / RECON", name:"URL Parser", desc:"Split protocol, host, port, path & params.", fn:function(s){var u=new URL(s.trim()),q={};u.searchParams.forEach(function(v,k){q[k]=v;});return JSON.stringify({protocol:u.protocol,host:u.hostname,port:u.port||"(default)",path:u.pathname,query:q,hash:u.hash},null,2);} },
    { id:"qs2j", cat:"TEXT / RECON", name:"Query String -> JSON", desc:"Parse a=1&b=2 into JSON.", fn:function(s){var q={},p=new URLSearchParams(s.trim().replace(/^\?/,""));p.forEach(function(v,k){q[k]=v;});return JSON.stringify(q,null,2);} },
    { id:"jfmt", cat:"TEXT / RECON", name:"JSON Format / Validate", desc:"Pretty-print & syntax-check JSON.", fn:function(s){return JSON.stringify(JSON.parse(s),null,2);} },
    { id:"jmin", cat:"TEXT / RECON", name:"JSON Minify", desc:"Compact JSON to single line.", fn:function(s){return JSON.stringify(JSON.parse(s));} },
    { id:"http", cat:"TEXT / RECON", name:"HTTP Headers / Cookies", desc:"Parse raw headers or Cookie: lines.", fn:function(s){var h={},ck={};s.split(/\r?\n/).forEach(function(ln){var i=ln.indexOf(":");if(i<1)return;var k=ln.slice(0,i).trim(),v=ln.slice(i+1).trim();h[k]=v;if(k.toLowerCase()==="cookie")v.split(";").forEach(function(c){var j=c.indexOf("=");if(j>0)ck[c.slice(0,j).trim()]=c.slice(j+1).trim();});});return JSON.stringify({headers:h,cookies:ck},null,2);} },
    { id:"text", cat:"TEXT / RECON", name:"Text Transform Suite", desc:"Key: rev | revwords | upper | lower | swap | strip | uniq | sort | num", keyLabel:"Mode (blank = all)", keyDef:"", fn:function(s,k){var m=(k||"").trim().toLowerCase(),ls=s.split(/\r?\n/);if(m==="rev")return s.split("").reverse().join("");if(m==="revwords")return s.split(/\s+/).reverse().join(" ");if(m==="upper")return s.toUpperCase();if(m==="lower")return s.toLowerCase();if(m==="swap")return s.replace(/[a-zA-Z]/g,function(c){return c===c.toUpperCase()?c.toLowerCase():c.toUpperCase();});if(m==="strip")return s.replace(/\s+/g,"");if(m==="uniq")return Array.from(new Set(ls)).join("\n");if(m==="sort")return ls.slice().sort().join("\n");if(m==="num")return ls.map(function(l,i){return(i+1)+": "+l;}).join("\n");return["CHARS: "+s.length+"  LINES: "+ls.length+"  WORDS: "+(s.trim()?s.trim().split(/\s+/).length:0),"REV  : "+s.split("").reverse().join(""),"UPPER: "+s.toUpperCase(),"LOWER: "+s.toLowerCase(),"STRIP: "+s.replace(/\s+/g,"")].join("\n");} },
    { id:"ioc", cat:"TEXT / RECON", name:"IOC & Pattern Extractor", desc:"Pull flags, URLs, emails, IPv4 & hashes.", fn:function(s){var grab=function(rx){return Array.from(new Set(s.match(rx)||[]));};var o={flags:grab(/\b[A-Za-z0-9_]{2,20}\{[^}\s]{3,120}\}/g),urls:grab(/https?:\/\/[^\s"'<>]+/g),emails:grab(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g),ipv4:grab(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g),hashes:grab(/\b[0-9a-fA-F]{32,128}\b/g)};return Object.keys(o).map(function(k){return k.toUpperCase()+" ("+o[k].length+"):\n"+(o[k].length?"  "+o[k].join("\n  "):"  (none)");}).join("\n\n");} }
  ];

  function init() {
    var wrap = document.querySelector(".bs-tools-wrap");
    if (!wrap || document.getElementById("bs-mode-bar")) return;
    if (Array.isArray(window.BS_ARSENAL_EXT)) {
      var seenIds = {};
      TOOLS.forEach(function (t) { seenIds[t.id] = true; });
      window.BS_ARSENAL_EXT.forEach(function (t) {
        if (t && t.id && !seenIds[t.id]) { TOOLS.push(t); seenIds[t.id] = true; }
      });
    }
    window.BS_ARSENAL_TOOLS = TOOLS;

    var autoPane = document.createElement("div");
    autoPane.id = "bs-mode-auto";
    autoPane.className = "bs-mode-pane";
    while (wrap.firstChild) autoPane.appendChild(wrap.firstChild);

    var modeBar = document.createElement("div");
    modeBar.id = "bs-mode-bar";
    modeBar.className = "bs-mode-bar";
    modeBar.innerHTML =
      '<button type="button" class="bs-mode-btn is-active" data-mode="auto">AUTO-DECODER (15 LAYERS)</button>' +
      '<button type="button" class="bs-mode-btn" data-mode="arsenal">CTF ARSENAL (' + TOOLS.length + ' TOOLS)</button>';

    var arPane = document.createElement("div");
    arPane.id = "bs-mode-arsenal";
    arPane.className = "bs-mode-pane is-hidden";

    var cats = ["ALL"];
    TOOLS.forEach(function (t) { if (cats.indexOf(t.cat) < 0) cats.push(t.cat); });

    arPane.innerHTML =
      '<div class="bs-ar-top">' +
        '<div class="bs-ar-cats">' + cats.map(function (c, idx) {
          return '<button type="button" class="bs-ar-cat' + (idx === 0 ? ' is-active' : '') + '" data-cat="' + c + '">' + c + '</button>';
        }).join("") + '</div>' +
        '<input type="text" id="bs-ar-search" class="bs-ar-search" placeholder="Search ' + TOOLS.length + ' tools (Base64, Ascii85, JWT, RSA, XOR, CIDR, magic, entropy, MD5, SHA-256...)" />' +
      '</div>' +
      '<div class="bs-ar-grid">' +
        '<div class="bs-ar-list" id="bs-ar-list"></div>' +
        '<div class="bs-ar-work">' +
          '<div class="bs-ar-hdr">' +
            '<div><h2 class="bs-ar-title" id="bs-ar-title"></h2><p class="bs-ar-desc" id="bs-ar-desc"></p></div>' +
            '<span class="bs-ar-badge" id="bs-ar-badge"></span>' +
          '</div>' +
          '<div class="bs-ar-keyrow is-hidden" id="bs-ar-keyrow">' +
            '<label class="bs-t-label" id="bs-ar-keylbl">KEY / PARAM</label>' +
            '<input type="text" id="bs-ar-key" class="bs-ar-key" />' +
          '</div>' +
          '<label class="bs-t-label">INPUT</label>' +
          '<textarea id="bs-ar-in" class="bs-ar-ta" placeholder="Paste input here..."></textarea>' +
          '<div class="bs-t-controls">' +
            '<button type="button" class="bs-t-btn is-go" id="bs-ar-run">RUN</button>' +
            '<button type="button" class="bs-t-btn is-primary" id="bs-ar-swap">SWAP IN &#8646; OUT</button>' +
            '<button type="button" class="bs-t-btn" id="bs-ar-toauto">SEND TO AUTO-DECODER</button>' +
            '<button type="button" class="bs-t-btn" id="bs-ar-copy">COPY OUT</button>' +
            '<button type="button" class="bs-t-btn" id="bs-ar-clear">CLEAR</button>' +
            '<label class="bs-t-opt-inline"><input type="checkbox" id="bs-ar-live" checked /> Auto-run</label>' +
          '</div>' +
          '<label class="bs-t-label">OUTPUT</label>' +
          '<textarea id="bs-ar-out" class="bs-ar-ta is-out" readonly placeholder="Output appears here..."></textarea>' +
          '<div class="bs-ar-meta"><span id="bs-ar-stat">Ready.</span><span id="bs-ar-count">' + TOOLS.length + ' tools loaded</span></div>' +
        '</div>' +
      '</div>';

    wrap.appendChild(modeBar);
    wrap.appendChild(autoPane);
    wrap.appendChild(arPane);

    var curCat = "ALL", curTool = TOOLS[0];
    var listEl = document.getElementById("bs-ar-list");
    var srchEl = document.getElementById("bs-ar-search");
    var titleEl = document.getElementById("bs-ar-title");
    var descEl = document.getElementById("bs-ar-desc");
    var badgeEl = document.getElementById("bs-ar-badge");
    var keyRow = document.getElementById("bs-ar-keyrow");
    var keyLbl = document.getElementById("bs-ar-keylbl");
    var keyEl = document.getElementById("bs-ar-key");
    var inEl = document.getElementById("bs-ar-in");
    var outEl = document.getElementById("bs-ar-out");
    var statEl = document.getElementById("bs-ar-stat");
    var cntEl = document.getElementById("bs-ar-count");
    var liveEl = document.getElementById("bs-ar-live");

    function runTool() {
      var val = inEl.value;
      if (!val.length) {
        outEl.classList.remove("is-err");
        outEl.value = "";
        statEl.textContent = "Ready.";
        return;
      }
      var t0 = performance.now();
      try {
        var res = curTool.fn(val, keyEl.value);
        outEl.classList.remove("is-err");
        outEl.value = String(res == null ? "" : res);
        statEl.textContent = "OK · in " + val.length + " chars -> out " + outEl.value.length + " chars · " + (performance.now() - t0).toFixed(1) + " ms";
      } catch (err) {
        outEl.classList.add("is-err");
        outEl.value = "ERROR: " + (err && err.message ? err.message : String(err));
        statEl.textContent = "Input error";
      }
    }

    function selectTool(t) {
      curTool = t;
      titleEl.textContent = t.name;
      descEl.textContent = t.desc;
      badgeEl.textContent = t.cat;
      if (t.keyLabel) {
        keyRow.classList.remove("is-hidden");
        keyLbl.textContent = t.keyLabel;
        keyEl.value = t.keyDef != null ? t.keyDef : "";
      } else {
        keyRow.classList.add("is-hidden");
        keyEl.value = "";
      }
      renderList();
      if (inEl.value.length && liveEl.checked) runTool();
    }

    function renderList() {
      var q = srchEl.value.trim().toLowerCase();
      var filt = TOOLS.filter(function (t) {
        if (curCat !== "ALL" && t.cat !== curCat) return false;
        if (!q) return true;
        return (t.name + " " + t.desc + " " + t.cat).toLowerCase().indexOf(q) >= 0;
      });
      cntEl.textContent = filt.length + " / " + TOOLS.length + " tools";
      listEl.innerHTML = filt.map(function (t) {
        return '<button type="button" class="bs-ar-item' + (t.id === curTool.id ? ' is-active' : '') + '" data-tid="' + t.id + '">' +
               '<span>' + t.name + '</span><span class="bs-ar-item-tag">' + t.cat.split(" ")[0] + '</span></button>';
      }).join("") || '<div style="padding:10px;font-size:0.68rem;color:rgba(255,255,255,0.45);">No matching tools.</div>';
    }

    function setMode(mode) {
      modeBar.querySelectorAll(".bs-mode-btn").forEach(function (b) {
        b.classList.toggle("is-active", b.getAttribute("data-mode") === mode);
      });
      autoPane.classList.toggle("is-hidden", mode !== "auto");
      arPane.classList.toggle("is-hidden", mode !== "arsenal");
    }

    modeBar.addEventListener("click", function (e) {
      var b = e.target.closest("[data-mode]");
      if (b) setMode(b.getAttribute("data-mode"));
    });
    arPane.querySelector(".bs-ar-cats").addEventListener("click", function (e) {
      var b = e.target.closest("[data-cat]");
      if (!b) return;
      curCat = b.getAttribute("data-cat");
      arPane.querySelectorAll(".bs-ar-cat").forEach(function (c) { c.classList.toggle("is-active", c === b); });
      renderList();
    });
    listEl.addEventListener("click", function (e) {
      var b = e.target.closest("[data-tid]");
      if (!b) return;
      var id = b.getAttribute("data-tid");
      for (var i = 0; i < TOOLS.length; i++) if (TOOLS[i].id === id) { selectTool(TOOLS[i]); break; }
    });
    srchEl.addEventListener("input", renderList);
    inEl.addEventListener("input", function () { if (liveEl.checked) runTool(); });
    keyEl.addEventListener("input", function () { if (liveEl.checked) runTool(); });
    document.getElementById("bs-ar-run").addEventListener("click", runTool);
    document.getElementById("bs-ar-swap").addEventListener("click", function () {
      if (outEl.classList.contains("is-err") || !outEl.value) return;
      inEl.value = outEl.value;
      runTool();
    });
    document.getElementById("bs-ar-toauto").addEventListener("click", function () {
      var src = (!outEl.classList.contains("is-err") && outEl.value) ? outEl.value : inEl.value;
      var autoIn = document.getElementById("bs-t-input");
      if (autoIn && src) { autoIn.value = src; setMode("auto"); autoIn.focus(); }
    });
    var copyBtn = document.getElementById("bs-ar-copy");
    copyBtn.addEventListener("click", function () {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(outEl.value).catch(function () {});
      var old = copyBtn.textContent; copyBtn.textContent = "COPIED!";
      setTimeout(function () { copyBtn.textContent = old; }, 1100);
    });
    document.getElementById("bs-ar-clear").addEventListener("click", function () {
      inEl.value = ""; outEl.value = ""; outEl.classList.remove("is-err"); statEl.textContent = "Cleared.";
    });

    selectTool(TOOLS[0]);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();