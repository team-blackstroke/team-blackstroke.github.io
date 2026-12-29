/* ==========================================================================
   BLACK STROKE v5.2 — BATCHED 60 FPS CONSTELLATION, AUDIO v2 & BS5 BUS
   DPR locked to 1, 3-bucket batched strokes, cached colors & live profiler.
   ========================================================================== */
(function () {
  "use strict";

  var PI2 = Math.PI * 2;
  var isCoarse = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var isLightPage = false;

  function safeGet(k, d) { try { var v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } }
  function isSfxOn() { return safeGet("bs_v4_sfx", "0") === "1"; }
  function isStealth() { return document.documentElement.classList.contains("bs-stealth"); }

  function parseRGB(str, fallback) {
    var parts = (str || "").split(",").map(function (n) { return parseInt(n.trim(), 10); });
    if (parts.length === 3 && !parts.some(isNaN)) return parts;
    return fallback;
  }
  function getThemeColors() {
    var cs = getComputedStyle(document.documentElement);
    return {
      c1: parseRGB(cs.getPropertyValue("--bs-rgb"), [225, 29, 72]),
      c2: parseRGB(cs.getPropertyValue("--bs-rgb-2"), [255, 45, 96]),
      name: (document.documentElement.getAttribute("data-theme") || "crimson").toUpperCase()
    };
  }

  /* ---------- Pre-computed Color Cache (Zero hot-loop allocations) ---------- */
  var themeCache = null;
  var colBuckets = ["", "", ""];
  var colTether = "";
  var colNode = "";
  var colHalo = "";
  var colWave = "";

  function refreshColors() {
    themeCache = getThemeColors();
    var c1 = themeCache.c1;
    var c2 = themeCache.c2;
    var c1s = c1[0] + "," + c1[1] + "," + c1[2];
    var c2s = c2[0] + "," + c2[1] + "," + c2[2];
    var scale = isLightPage ? 0.78 : 1.0;
    colBuckets[0] = "rgba(" + c2s + "," + (0.09 * scale).toFixed(2) + ")";
    colBuckets[1] = "rgba(" + c2s + "," + (0.19 * scale).toFixed(2) + ")";
    colBuckets[2] = "rgba(" + c2s + "," + (0.31 * scale).toFixed(2) + ")";
    colTether = "rgba(" + c2s + ",0.46)";
    colNode   = "rgba(" + c2s + "," + (isLightPage ? "0.62" : "0.78") + ")";
    colHalo   = "rgba(" + c1s + "," + (isLightPage ? "0.14" : "0.22") + ")";
    colWave   = "rgba(" + c2s + ",0.55)";
  }

  /* ---------- Audio Synth Engine v2 ---------- */
  var actx = null;
  function getAC() {
    if (!isSfxOn()) return null;
    try {
      if (!actx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        actx = new AC();
      }
      if (actx.state === "suspended") actx.resume();
      return actx;
    } catch (e) { return null; }
  }
  function playTone(f0, f1, dur, type, vol, delay) {
    var ctx = getAC();
    if (!ctx) return;
    var t0 = ctx.currentTime + (delay || 0);
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = type || "triangle";
    osc.frequency.setValueAtTime(f0, t0);
    if (f1 && f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
    g.gain.setValueAtTime(vol || 0.03, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }
  var SFX = {
    ping:  function () { playTone(980, 1460, 0.07, "sine", 0.02); },
    pulse: function () { playTone(180, 48, 0.34, "sawtooth", 0.032); playTone(520, 960, 0.16, "triangle", 0.02, 0.03); },
    drop:  function () { playTone(160, 42, 0.42, "sawtooth", 0.03); playTone(640, 180, 0.25, "triangle", 0.022, 0.08); },
    key:   function () { playTone(860 + Math.random() * 140, 400, 0.025, "square", 0.008); },
    chime: function () { playTone(523.25, 523.25, 0.12, "triangle", 0.024); playTone(659.25, 659.25, 0.14, "triangle", 0.024, 0.08); playTone(1046.5, 1046.5, 0.24, "sine", 0.022, 0.16); },
    lock:  function () { playTone(440, 880, 0.06, "triangle", 0.022); }
  };

  /* ---------- Toast Notification Bus ---------- */
  function ensureToastBox() {
    var box = document.getElementById("bs-v5-toasts");
    if (!box) {
      box = document.createElement("div");
      box.id = "bs-v5-toasts";
      box.setAttribute("aria-live", "polite");
      document.body.appendChild(box);
    }
    return box;
  }
  function toast(title, msg, kind, ms) {
    var box = ensureToastBox();
    var el = document.createElement("div");
    el.className = "bs-v5-toast";
    if (kind) el.setAttribute("data-kind", kind);
    var k = document.createElement("div");
    k.className = "bs-v5-toast-k";
    k.textContent = title || "BLACKSTROKE // SYS";
    var m = document.createElement("div");
    m.className = "bs-v5-toast-m";
    m.textContent = msg || "";
    el.appendChild(k);
    el.appendChild(m);
    box.appendChild(el);
    if (kind === "xp") SFX.chime();
    while (box.children.length > 4) box.removeChild(box.firstChild);
    setTimeout(function () {
      el.classList.add("is-out");
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 300);
    }, ms || 2800);
  }

  /* ---------- EMP Flash & Dual Burst ---------- */
  var shockFn = null;
  function emp(x, y) {
    if (reduceMotion || isStealth()) return;
    var fl = document.getElementById("bs-v5-emp-flash");
    if (!fl) {
      fl = document.createElement("div");
      fl.id = "bs-v5-emp-flash";
      fl.setAttribute("aria-hidden", "true");
      document.body.appendChild(fl);
    }
    fl.style.setProperty("--ex", (typeof x === "number" ? x + "px" : "50%"));
    fl.style.setProperty("--ey", (typeof y === "number" ? y + "px" : "50%"));
    fl.classList.remove("is-fire");
    void fl.offsetWidth;
    fl.classList.add("is-fire");
    if (shockFn) shockFn(typeof x === "number" ? x : window.innerWidth * 0.5, typeof y === "number" ? y : window.innerHeight * 0.5, 2.0);
    SFX.pulse();
  }

  function clickBurst(x, y) {
    if (reduceMotion || isStealth()) return;
    [false, true].forEach(function (outer) {
      var r = document.createElement("div");
      r.className = "bs-v5-burst" + (outer ? " is-outer" : "");
      r.style.left = x + "px";
      r.style.top = y + "px";
      document.body.appendChild(r);
      setTimeout(function () { if (r.parentNode) r.parentNode.removeChild(r); }, 820);
    });
    if (shockFn) shockFn(x, y, 1.0);
  }

  /* ---------- Batched 60 FPS Constellation Engine ---------- */
  var currentFps = 60;
  var avgDrawMs = 0;
  var nodeCountLive = 0;
  var pausedByMode = false;
  var canvasRef = null;

  function mountConstellation() {
    if (reduceMotion) return;
    var canvas = document.getElementById("bs-v5-canvas");
    if (!canvas) {
      canvas = document.createElement("canvas");
      canvas.id = "bs-v5-canvas";
      canvas.setAttribute("aria-hidden", "true");
      document.body.appendChild(canvas);
    }
    canvasRef = canvas;
    var ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    var W = 0, H = 0;
    var nodes = [];
    var sparks = [];
    var waves = [];
    var b0 = [], b1 = [], b2 = [], tethers = [];
    var mouse = { x: -9999, y: -9999, active: false };
    var cleared = false;
    var fpsEl = null;

    function targetCount() {
      var area = window.innerWidth * window.innerHeight;
      if (isLightPage) {
        return Math.max(16, Math.min(28, Math.round(area / 50000)));
      }
      return Math.max(26, Math.min(isCoarse ? 28 : 48, Math.round(area / 30000)));
    }

    function makeNode() {
      var spd = 0.24 + Math.random() * 0.40;
      var ang = Math.random() * PI2;
      return {
        x: Math.random() * W,
        y: Math.random() * H,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        r: 1.4 + Math.random() * 1.9
      };
    }

    function resize() {
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = W;
      canvas.height = H;
      canvas.style.width = W + "px";
      canvas.style.height = H + "px";
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      var want = targetCount();
      while (nodes.length < want) nodes.push(makeNode());
      if (nodes.length > want) nodes.length = want;
      nodeCountLive = nodes.length;
    }

    shockFn = function (x, y, power) {
      if (isStealth() || pausedByMode) return;
      waves.push({ x: x, y: y, r: 8, max: 195 * (power || 1), alpha: 0.68 });
      var sparkCount = Math.round((power || 1) * (isLightPage ? 5 : 9));
      for (var i = 0; i < sparkCount; i++) {
        var ang = Math.random() * PI2;
        var spd = (1.6 + Math.random() * 4.0) * (power > 1.2 ? 1.3 : 1);
        sparks.push({
          x: x, y: y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 1,
          decay: 0.024 + Math.random() * 0.024,
          size: 1.5 + Math.random() * 1.8
        });
      }
      if (sparks.length > 80) sparks.splice(0, sparks.length - 80);
      var radius = 175 * (power || 1);
      for (var j = 0; j < nodes.length; j++) {
        var n = nodes[j];
        var dx = n.x - x, dy = n.y - y;
        var dSq = dx * dx + dy * dy;
        if (dSq > 1 && dSq < radius * radius) {
          var d = Math.sqrt(dSq);
          var f = ((radius - d) / radius) * 3.2 * (power || 1);
          n.vx += (dx / d) * f;
          n.vy += (dy / d) * f;
        }
      }
    };

    refreshColors();
    resize();
    window.addEventListener("resize", resize, { passive: true });
    document.addEventListener("pointermove", function (e) {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.active = true;
    }, { passive: true });
    document.addEventListener("pointerleave", function () { mouse.active = false; });

    var frames = 0;
    var fpsTimer = performance.now();
    var drawAccum = 0;
    var drawSamples = 0;
    var linkDist = isLightPage ? 150 : 158;
    var linkDistSq = linkDist * linkDist;

    function strokeBatch(arr, color) {
      if (!arr.length) return;
      ctx.strokeStyle = color;
      ctx.beginPath();
      for (var i = 0; i < arr.length; i += 4) {
        ctx.moveTo(arr[i], arr[i + 1]);
        ctx.lineTo(arr[i + 2], arr[i + 3]);
      }
      ctx.stroke();
    }

    function tick(now) {
      requestAnimationFrame(tick);
      if (document.hidden) return;

      // Always keep FPS readout ticking (enables live stealth on/off A/B test)
      frames++;
      if (now - fpsTimer >= 1000) {
        currentFps = Math.min(240, Math.round((frames * 1000) / (now - fpsTimer)));
        avgDrawMs = drawSamples ? +(drawAccum / drawSamples).toFixed(2) : 0;
        drawAccum = 0;
        drawSamples = 0;
        frames = 0;
        fpsTimer = now;
        if (!fpsEl) fpsEl = document.getElementById("bs-v5-fps");
        if (fpsEl) fpsEl.textContent = currentFps + " FPS";
      }

      if (isStealth() || pausedByMode) {
        if (!cleared) { ctx.clearRect(0, 0, W, H); cleared = true; }
        return;
      }
      cleared = false;

      var t0 = performance.now();
      ctx.clearRect(0, 0, W, H);

      var len = nodes.length;
      for (var i = 0; i < len; i++) {
        var n = nodes[i];
        if (mouse.active && !isCoarse) {
          var dx = mouse.x - n.x, dy = mouse.y - n.y;
          var dSq = dx * dx + dy * dy;
          if (dSq < 25600 && dSq > 16) {
            var d = Math.sqrt(dSq);
            if (d < 82) { n.vx -= (dx / d) * 0.085; n.vy -= (dy / d) * 0.085; }
            else { n.vx += (dx / d) * 0.011; n.vy += (dy / d) * 0.011; }
          }
        }
        var spSq = n.vx * n.vx + n.vy * n.vy;
        if (spSq > 0.81) { n.vx *= 0.955; n.vy *= 0.955; }
        else if (spSq < 0.02) { n.vx *= 1.02; n.vy *= 1.02; }

        n.x += n.vx;
        n.y += n.vy;
        if (n.x < -12) n.x = W + 12;
        else if (n.x > W + 12) n.x = -12;
        if (n.y < -12) n.y = H + 12;
        else if (n.y > H + 12) n.y = -12;
      }

      // 3-bucket filament batching (just 3 stroke calls instead of 100s)
      b0.length = 0; b1.length = 0; b2.length = 0; tethers.length = 0;
      for (var a = 0; a < len; a++) {
        var na = nodes[a];
        for (var b = a + 1; b < len; b++) {
          var nb = nodes[b];
          var ddx = na.x - nb.x, ddy = na.y - nb.y;
          var distSq = ddx * ddx + ddy * ddy;
          if (distSq < linkDistSq) {
            var ratio = 1 - distSq / linkDistSq;
            if (ratio < 0.34) b0.push(na.x, na.y, nb.x, nb.y);
            else if (ratio < 0.68) b1.push(na.x, na.y, nb.x, nb.y);
            else b2.push(na.x, na.y, nb.x, nb.y);
          }
        }
        if (mouse.active && !isCoarse) {
          var mdx = na.x - mouse.x, mdy = na.y - mouse.y;
          if (mdx * mdx + mdy * mdy < 30625) {
            tethers.push(na.x, na.y, mouse.x, mouse.y);
          }
        }
      }

      ctx.lineWidth = 1;
      strokeBatch(b0, colBuckets[0]);
      strokeBatch(b1, colBuckets[1]);
      strokeBatch(b2, colBuckets[2]);
      strokeBatch(tethers, colTether);

      // Batched node dots (1 fill call) + larger node halos (1 fill call)
      ctx.fillStyle = colNode;
      ctx.beginPath();
      for (var k = 0; k < len; k++) {
        var nd = nodes[k];
        ctx.moveTo(nd.x + nd.r, nd.y);
        ctx.arc(nd.x, nd.y, nd.r, 0, PI2);
      }
      ctx.fill();

      ctx.fillStyle = colHalo;
      ctx.beginPath();
      for (var h = 0; h < len; h++) {
        var nh = nodes[h];
        if (nh.r > 2.3) {
          var hr = nh.r * 2.9;
          ctx.moveTo(nh.x + hr, nh.y);
          ctx.arc(nh.x, nh.y, hr, 0, PI2);
        }
      }
      ctx.fill();

      // Active shockwaves (only when clicked)
      if (waves.length) {
        ctx.strokeStyle = colWave;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (var w = waves.length - 1; w >= 0; w--) {
          var wv = waves[w];
          wv.r += 8.8;
          wv.alpha *= 0.90;
          if (wv.r >= wv.max || wv.alpha < 0.04) { waves.splice(w, 1); continue; }
          ctx.moveTo(wv.x + wv.r, wv.y);
          ctx.arc(wv.x, wv.y, wv.r, 0, PI2);
        }
        ctx.stroke();
      }

      // Active sparks (batched into 1 fill call)
      if (sparks.length) {
        ctx.fillStyle = colNode;
        ctx.beginPath();
        for (var s = sparks.length - 1; s >= 0; s--) {
          var sp = sparks[s];
          sp.x += sp.vx;
          sp.y += sp.vy;
          sp.vx *= 0.94;
          sp.vy *= 0.94;
          sp.life -= sp.decay;
          if (sp.life <= 0) { sparks.splice(s, 1); continue; }
          var sr = sp.size * sp.life;
          ctx.moveTo(sp.x + sr, sp.y);
          ctx.arc(sp.x, sp.y, sr, 0, PI2);
        }
        ctx.fill();
      }

      drawAccum += (performance.now() - t0);
      drawSamples++;
    }
    requestAnimationFrame(tick);
  }

  /* ---------- HUD Frame Corners & Telemetry Badge ---------- */
  function mountCornersAndBadge() {
    if (!document.getElementById("bs-v5-corners")) {
      var cr = document.createElement("div");
      cr.id = "bs-v5-corners";
      cr.setAttribute("aria-hidden", "true");
      cr.innerHTML = '<span class="c-tl"></span><span class="c-tr"></span><span class="c-bl"></span><span class="c-br"></span>';
      document.body.appendChild(cr);
    }
    if (!document.getElementById("bs-v5-hud-badge")) {
      var b = document.createElement("div");
      b.id = "bs-v5-hud-badge";
      b.innerHTML =
        '<span class="bs-v5-dot"></span>' +
        '<span>V5.2</span>' +
        '<span class="bs-v5-hide-sm">&middot; <strong id="bs-v5-theme-lbl">' + themeCache.name + '</strong></span>' +
        '<span class="bs-v5-hide-sm">&middot; <span id="bs-v5-fps">60 FPS</span></span>' +
        '<button type="button" id="bs-v5-pulse-btn" title="Fire EMP Shockwave">PULSE</button>';
      document.body.appendChild(b);
      document.getElementById("bs-v5-pulse-btn").addEventListener("click", function (e) {
        e.stopPropagation();
        var r = this.getBoundingClientRect();
        emp(r.left + r.width / 2, r.top + r.height / 2);
        toast("EMP // DISCHARGE", "Network constellation re-synchronized.", "", 2000);
      });
    }
  }

  /* ---------- Interactive 3D Hero Title Parallax ---------- */
  function bindHeroParallax() {
    if (isCoarse || reduceMotion || !document.body.classList.contains("bs-page-index")) return;
    var h1 = document.querySelector(".bs-hero-title, h1");
    if (!h1) return;
    var raf = null, lx = 0, ly = 0;
    document.addEventListener("pointermove", function (e) {
      lx = (e.clientX / Math.max(1, window.innerWidth)) - 0.5;
      ly = (e.clientY / Math.max(1, window.innerHeight)) - 0.5;
      if (raf) return;
      raf = requestAnimationFrame(function () {
        raf = null;
        h1.style.setProperty("--hry", (lx * 10).toFixed(2) + "deg");
        h1.style.setProperty("--hrx", (-ly * 7).toFixed(2) + "deg");
      });
    }, { passive: true });
  }

  function watchThemeChanges() {
    var last = document.documentElement.getAttribute("data-theme") || "crimson";
    var obs = new MutationObserver(function () {
      var now = document.documentElement.getAttribute("data-theme") || "crimson";
      refreshColors();
      var lbl = document.getElementById("bs-v5-theme-lbl");
      if (lbl) lbl.textContent = themeCache.name;
      if (now !== last) {
        last = now;
        emp();
        SFX.drop();
        toast("THEME // SHIFT", "Palette locked: " + themeCache.name, "", 1900);
      }
    });
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  }

  function bindClickBursts() {
    document.addEventListener("pointerdown", function (e) {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      if (e.target && e.target.closest && e.target.closest("input, textarea, select")) return;
      clickBurst(e.clientX, e.clientY);
      if (e.target && e.target.closest && e.target.closest("button, a")) SFX.lock();
    }, { passive: true });
  }

  /* ---------- Register fpsdebug terminal command ---------- */
  var termTries = 0;
  function bindProfilerCmd() {
    var b = window.BS5;
    if (!b || !b.term || typeof b.term.registerCmd !== "function") {
      if (termTries < 30) { termTries++; setTimeout(bindProfilerCmd, 150); }
      return;
    }
    b.term.registerCmd("fpsdebug", "Show live FPS, draw ms & active canvases", function () {
      var canvases = Array.from(document.querySelectorAll("canvas"));
      var turbo = document.documentElement.classList.contains("bs-perf-turbo");
      b.term.print("=== FPS TELEMETRY PROFILER ===", "t-hi");
      b.term.print("  FPS        : " + currentFps + "  |  BS5 draw: " + avgDrawMs + " ms/frame", currentFps >= 50 ? "t-ok" : "t-warn");
      b.term.print("  Viewport   : " + window.innerWidth + "x" + window.innerHeight + "  |  win.DPR: " + (window.devicePixelRatio || 1), "t-muted");
      b.term.print("  Turbo CSS  : " + (turbo ? "ON" : "OFF") + "  |  Nodes: " + nodeCountLive + "  |  Stealth: " + (isStealth() ? "ON" : "OFF"), "t-info");
      b.term.print("  Canvases   : " + canvases.length + " total on page", canvases.length > 1 ? "t-warn" : "t-ok");
      canvases.forEach(function (c, idx) {
        var st = window.getComputedStyle(c);
        b.term.print("    [" + idx + "] #" + (c.id || "no-id") + " " + c.width + "x" + c.height + " display:" + st.display + " opacity:" + st.opacity, "t-muted");
      });
    });
  }

  /* ---------- Preserve existing BS5 props (perf/term/intel) ---------- */
  var bus = window.BS5 || {};
  bus.version = "5.2-P1-FAST";
  bus.sfx = SFX;
  bus.toast = toast;
  bus.emp = emp;
  bus.burst = clickBurst;
  bus.getThemeColors = getThemeColors;
  bus.isStealth = isStealth;
  bus.setCanvasPaused = function (flag) {
    pausedByMode = !!flag;
    if (canvasRef) canvasRef.style.opacity = pausedByMode ? "0" : (isLightPage ? "0.42" : "0.92");
  };
  bus.getFps = function () { return currentFps; };
  bus.getDrawMs = function () { return avgDrawMs; };
  bus.modules = bus.modules || {};
  bus.modules.p1 = true;
  window.BS5 = bus;

  function init() {
    isLightPage = !document.body.classList.contains("bs-page-index");
    refreshColors();
    mountConstellation();
    mountCornersAndBadge();
    bindHeroParallax();
    watchThemeChanges();
    bindClickBursts();
    setTimeout(bindProfilerCmd, 150);
    setTimeout(function () {
      toast("V5.2 // TURBO ONLINE", "Batched 60 FPS canvas & fpsdebug active.", "", 2400);
    }, 1050);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();