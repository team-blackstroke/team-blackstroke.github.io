/* BlackStroke v5 - Mobile Hamburger Menu + Corner HUD Stacker/Collapse + Editor Fixes */
(function () {
  "use strict";

  var origBodyPadTop = null;
  var appliedEls = [];
  var running = false;
  var timer = null;
  var globalListenersBound = false;
  var hudCache = { left: [], right: [] };
  var hudLastScan = 0;
  var hudMobCollapsed = true;
  var hudToggleBtn = null;

  function isMobile(bp) {
    return (window.innerWidth || document.documentElement.clientWidth || 1024) <= (bp || 900);
  }

  function vw() {
    return document.documentElement.clientWidth || window.innerWidth || 360;
  }

  function vh() {
    return window.innerHeight || document.documentElement.clientHeight || 640;
  }

  function isVisible(el) {
    if (!el || !el.getBoundingClientRect) return false;
    var cs = window.getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity) === 0) return false;
    var r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }

  function visChildren(el) {
    var out = [];
    if (!el || !el.children) return out;
    for (var i = 0; i < el.children.length; i++) {
      var ch = el.children[i];
      if (!ch || ch.nodeType !== 1) continue;
      if (ch.classList && ch.classList.contains("bs-mnav-toggle")) continue;
      if (ch.tagName === "SCRIPT" || ch.tagName === "STYLE") continue;
      var cs = window.getComputedStyle(ch);
      if (cs.display === "none" && !ch.classList.contains("bs-mnav-item")) continue;
      out.push(ch);
    }
    return out;
  }

  function closeAllMenus() {
    var openBars = document.querySelectorAll(".bs-mnav-host.bs-mnav-open");
    for (var i = 0; i < openBars.length; i++) {
      var bar = openBars[i];
      bar.classList.remove("bs-mnav-open");
      var btn = bar.querySelector(".bs-mnav-toggle");
      if (btn) {
        btn.setAttribute("aria-expanded", "false");
        var lbl = btn.querySelector(".bs-burger-lbl");
        if (lbl) lbl.textContent = "MENU";
      }
    }
    document.documentElement.classList.remove("bs-mnav-is-open");
  }

  function bindGlobalMenuListeners() {
    if (globalListenersBound) return;
    globalListenersBound = true;

    document.addEventListener("click", function (e) {
      var openBars = document.querySelectorAll(".bs-mnav-host.bs-mnav-open");
      if (!openBars.length) return;
      for (var i = 0; i < openBars.length; i++) {
        if (!openBars[i].contains(e.target)) {
          closeAllMenus();
          break;
        }
      }
    }, true);

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeAllMenus();
    });
  }

  function findRowContainer(bar) {
    var row = bar;
    for (var depth = 0; depth < 5; depth++) {
      var kids = visChildren(row);
      if (kids.length === 1) {
        var only = kids[0];
        if (/^(DIV|NAV|SECTION|HEADER|UL)$/i.test(only.tagName) && visChildren(only).length >= 2) {
          row = only;
          continue;
        }
      }
      if (kids.length >= 2) {
        var k0 = kids[0];
        var k0Links = k0.querySelectorAll ? k0.querySelectorAll("a, button, select").length : 0;
        var k0Kids = visChildren(k0).length;
        if (k0Links >= 4 && k0Kids >= 2 && /^(DIV|NAV|SECTION)$/i.test(k0.tagName) && kids.length <= 2) {
          row = k0;
          continue;
        }
      }
      break;
    }
    return row;
  }

  function markInside(bar) {
    var inner = bar.querySelectorAll("header, nav, .navbar, .nav-bar, .site-header");
    for (var i = 0; i < inner.length; i++) {
      inner[i].classList.add("bs-mnav-inside");
    }
  }

  function initMenuForBar(bar) {
    if (!bar || bar.getAttribute("data-bs-mnav-ready") === "1") return;
    if (bar.closest && (bar.closest(".bs-mnav-host") || bar.closest("#bs-p4-deck, #bs-p4-cs-bg, footer, .footer"))) return;
    var mainHdr = document.getElementById("siteHeader");
    if (mainHdr && bar !== mainHdr) return;

    var controls = bar.querySelectorAll("a, button, select");
    if (controls.length < 3) return;

    var r = bar.getBoundingClientRect();
    var cs = window.getComputedStyle(bar);
    var isTop = (cs.position === "fixed" || cs.position === "sticky") ? (r.top <= 40) : (r.top <= 240);
    if (!isTop && window.scrollY < 40) return;

    var row = findRowContainer(bar);
    var kids = visChildren(row);
    if (kids.length < 2) return;

    var brand = null;
    for (var i = 0; i < kids.length; i++) {
      var k = kids[i];
      var cls = (typeof k.className === "string") ? k.className : "";
      var txt = (k.textContent || "").toUpperCase();
      var cnt = k.querySelectorAll ? k.querySelectorAll("a").length : 0;
      if ((/\b(brand|logo|site-title|nav-brand)\b/i.test(cls) || txt.indexOf("BLACK STROKE") >= 0) && cnt <= 2) {
        brand = k;
        break;
      }
    }
    if (!brand) brand = kids[0];

    bar.classList.add("bs-mnav-host");
    row.classList.add("bs-mnav-row");
    brand.classList.add("bs-mnav-brand");
    markInside(bar);

    for (var j = 0; j < kids.length; j++) {
      var it = kids[j];
      if (it === brand) continue;
      it.classList.add("bs-mnav-item");
      var aCount = it.querySelectorAll ? it.querySelectorAll("a").length : 0;
      var hasSelOrBtn = it.querySelector ? !!it.querySelector("select, button") : false;
      var isSingle = /^(A|BUTTON|SELECT)$/i.test(it.tagName);

      if (isSingle) {
        it.classList.add("bs-mnav-single");
      } else if (aCount >= 2) {
        it.classList.add("bs-mnav-links");
        var subDivs = it.querySelectorAll("div, .nav-actions, .nav-right, .nav-controls");
        for (var s = 0; s < subDivs.length; s++) {
          var sd = subDivs[s];
          if (sd.querySelector("select") && sd.querySelectorAll("a").length <= 1) {
            sd.classList.add("bs-mnav-sub-actions");
          }
        }
      } else if (hasSelOrBtn || aCount === 1) {
        it.classList.add("bs-mnav-actions");
      } else {
        it.classList.add("bs-mnav-single");
      }
    }

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "bs-mnav-toggle";
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-label", "Toggle navigation menu");
    btn.innerHTML = "<span class='bs-burger-ico' aria-hidden='true'><span></span><span></span><span></span></span><span class='bs-burger-lbl'>MENU</span>";

    btn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      var willOpen = !bar.classList.contains("bs-mnav-open");
      if (willOpen) {
        var spacer = document.getElementById("bs-nav-spacer");
        if (spacer && isVisible(spacer)) {
          var sh = Math.round(spacer.getBoundingClientRect().height);
          if (sh >= 20 && sh <= 120) {
            document.documentElement.style.setProperty("--bs-nav-closed-h", sh + "px");
          }
        }
      }
      closeAllMenus();
      if (willOpen) {
        bar.classList.add("bs-mnav-open");
        document.documentElement.classList.add("bs-mnav-is-open");
        btn.setAttribute("aria-expanded", "true");
        btn.querySelector(".bs-burger-lbl").textContent = "CLOSE";
      }
    });

    bar.addEventListener("click", function (ev) {
      if (!bar.classList.contains("bs-mnav-open")) return;
      var lnk = ev.target && ev.target.closest ? ev.target.closest("a") : null;
      if (lnk && !brand.contains(lnk)) {
        setTimeout(closeAllMenus, 60);
      }
    });

    row.insertBefore(btn, brand.nextSibling);
    bar.setAttribute("data-bs-mnav-ready", "1");
    bindGlobalMenuListeners();
  }

  function setupMobileMenus() {
    var cands = document.querySelectorAll("header, nav, .navbar, .nav-bar, .site-header, .topbar, .top-bar, #navbar, #header");
    var roots = [];
    for (var i = 0; i < cands.length; i++) {
      var el = cands[i];
      if (!el || el.nodeType !== 1) continue;
      if (el.closest && (el.closest("#bs-p4-deck") || el.closest("#bs-p4-cs-bg") || el.closest("footer") || el.closest(".footer"))) continue;
      var nested = false;
      for (var j = 0; j < cands.length; j++) {
        if (i !== j && cands[j].contains(el)) { nested = true; break; }
      }
      if (!nested) roots.push(el);
    }
    for (var r = 0; r < roots.length; r++) {
      initMenuForBar(roots[r]);
    }
  }

  /* --- EDITOR ATTRIBUTES (stop mobile keyboards auto-capitalizing printf -> Printf) --- */
  function tagCodeEditors() {
    var tas = document.querySelectorAll("textarea");
    for (var i = 0; i < tas.length; i++) {
      var ta = tas[i];
      ta.setAttribute("autocapitalize", "off");
      ta.setAttribute("autocorrect", "off");
      ta.setAttribute("autocomplete", "off");
      ta.setAttribute("spellcheck", "false");
      var p = ta.parentElement;
      for (var d = 0; d < 2 && p && p !== document.body; d++) {
        if (p.querySelector("pre, code")) {
          p.setAttribute("data-bs-editor", "1");
          break;
        }
        p = p.parentElement;
      }
    }
  }

  /* --- CORNER HUD STACKER (Desktop side-by-side) + COLLAPSE TOGGLE (Mobile <= 680px) --- */
  var HUD_SKIP_RE = /bs-mnav|bs-hud-mob-toggle|modal|overlay|backdrop|cs-bg|toast|snackbar|notif|alert|flash|popup|tooltip|popover|dropdown|autocomplete|bs-ws-|CodeMirror/i;

  function ensureHudToggle() {
    if (hudToggleBtn && document.body.contains(hudToggleBtn)) return hudToggleBtn;
    var existing = document.getElementById("bs-hud-mob-toggle");
    if (existing) { hudToggleBtn = existing; return existing; }
    var btn = document.createElement("button");
    btn.type = "button";
    btn.id = "bs-hud-mob-toggle";
    btn.setAttribute("aria-expanded", hudMobCollapsed ? "false" : "true");
    btn.textContent = hudMobCollapsed ? "HUD" : "HIDE HUD";
    btn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      hudMobCollapsed = !hudMobCollapsed;
      btn.setAttribute("aria-expanded", hudMobCollapsed ? "false" : "true");
      btn.textContent = hudMobCollapsed ? "HUD" : "HIDE HUD";
      document.documentElement.classList.toggle("bs-hud-mob-collapsed", hudMobCollapsed);
      if (!hudMobCollapsed) {
        applyCornerHudLayout(true);
      }
    });
    document.body.appendChild(btn);
    hudToggleBtn = btn;
    return btn;
  }

  function isHudCandidate(el, width, height) {
    if (!el || el.nodeType !== 1 || !document.body.contains(el)) return false;
    var tag = el.tagName;
    if (tag === "HTML" || tag === "HEAD" || tag === "BODY" || tag === "SCRIPT" || tag === "STYLE" || tag === "CANVAS" || tag === "SVG" || tag === "HEADER" || tag === "MAIN") return false;
    if (el.id === "siteHeader" || el.id === "bs-p4-cs-bg" || el.id === "bs-p4-cs" || el.id === "bs-hud-mob-toggle") return false;
    var ident = (el.id || "") + " " + (typeof el.className === "string" ? el.className : "");
    if (HUD_SKIP_RE.test(ident)) return false;
    if (el.getAttribute("role") === "alert" || el.getAttribute("aria-live") === "polite") return false;
    if (el.closest && el.closest("#bs-p4-cs-bg, .bs-mnav-host, #bs-p4-deck, .CodeMirror")) return false;
    if (el.querySelector && el.querySelector("textarea, .CodeMirror, form")) return false;

    var cs = window.getComputedStyle(el);
    if (cs.position !== "fixed") return false;
    if (cs.display === "none") return false;
    var alreadyTagged = el.getAttribute("data-bs-hud-pill") === "1";
    if (!alreadyTagged && (cs.visibility === "hidden" || parseFloat(cs.opacity) === 0)) return false;
    if (!alreadyTagged && cs.pointerEvents === "none") return false;

    var txt = (el.textContent || "").replace(/\s+/g, " ").trim();
    if (txt.length < 2 || txt.length > 140) return false;

    var r = el.getBoundingClientRect();
    var maxW = width < 640 ? (width - 14) : Math.min(540, width * 0.52);
    if (r.width < 34 || r.width > maxW) return false;
    if (r.height < 16 || r.height > 135) return false;
    if (r.bottom < height - 420 || r.bottom > height + 30 || r.top < height * 0.28) return false;
    return true;
  }

  function leftPriority(el) {
    var t = (el.textContent || "").toUpperCase();
    if (t.indexOf("BS SYNC") >= 0) return 10;
    if (t.indexOf("FPS") >= 0 || t.indexOf("PULSE") >= 0) return 20;
    return 50;
  }

  function rightPriority(el) {
    var id = el.id || "";
    var t = (el.textContent || "").toUpperCase();
    if (id === "bs-p4-cs-fab" || t.indexOf("CHEATSHEET") >= 0) return 10;
    if (t.indexOf("PKT") >= 0 || t.indexOf("SFX") >= 0 || t.indexOf("TERM") >= 0 || t.indexOf("UTC") >= 0) return 20;
    if (t.indexOf("LVL") >= 0 || t.indexOf("OPS") >= 0) return 30;
    if (t.indexOf("DEFAULT") >= 0 || /P\d/.test(t)) return 40;
    return 60;
  }

  function setHudProp(el, prop, val) {
    if (el.style.getPropertyValue(prop) !== val || el.style.getPropertyPriority(prop) !== "important") {
      el.style.setProperty(prop, val, "important");
    }
  }

  function scanCornerHuds() {
    var width = vw();
    var height = vh();
    var pool = [];
    var seen = [];

    function addIf(el) {
      if (!el || seen.indexOf(el) >= 0) return;
      seen.push(el);
      if (isHudCandidate(el, width, height)) pool.push(el);
    }

    var fab = document.getElementById("bs-p4-cs-fab");
    if (fab) addIf(fab);
    var q = document.querySelectorAll("body > *, body > div > *");
    for (var i = 0; i < q.length; i++) addIf(q[i]);

    var outer = [];
    for (var j = 0; j < pool.length; j++) {
      var cand = pool[j];
      var hasParent = false;
      for (var k = 0; k < pool.length; k++) {
        if (j !== k && pool[k].contains(cand)) { hasParent = true; break; }
      }
      if (!hasParent) {
        cand.setAttribute("data-bs-hud-pill", "1");
        outer.push(cand);
      }
    }

    var left = [];
    var right = [];
    for (var m = 0; m < outer.length; m++) {
      var el = outer[m];
      var r = el.getBoundingClientRect();
      var cx = r.left + r.width / 2;
      var distL = Math.max(0, r.left);
      var distR = Math.max(0, width - r.right);
      if (el.id === "bs-p4-cs-fab") {
        right.push(el);
      } else if (width < 680) {
        if (distL <= distR) left.push(el);
        else right.push(el);
      } else if (r.left <= width * 0.25 && cx < width * 0.48) {
        left.push(el);
      } else if (r.right >= width * 0.75 && cx > width * 0.52) {
        right.push(el);
      }
    }

    left.sort(function (a, b) {
      var d = leftPriority(a) - leftPriority(b);
      return d !== 0 ? d : a.getBoundingClientRect().left - b.getBoundingClientRect().left;
    });
    right.sort(function (a, b) {
      var d = rightPriority(a) - rightPriority(b);
      return d !== 0 ? d : b.getBoundingClientRect().bottom - a.getBoundingClientRect().bottom;
    });

    hudCache.left = left;
    hudCache.right = right;
    hudLastScan = Date.now();
  }

  function applyCornerHudLayout(forceRescan) {
    if (!document.body) return;
    if (forceRescan || (Date.now() - hudLastScan > 1500) || (hudCache.left.length + hudCache.right.length === 0)) {
      scanCornerHuds();
    }

    var width = vw();
    var height = vh();
    var edge = width <= 680 ? 8 : 12;
    var gapX = 8;
    var gapY = 6;

    if (width <= 680) {
      ensureHudToggle();
      document.documentElement.classList.toggle("bs-hud-mob-collapsed", hudMobCollapsed);
      if (hudToggleBtn) {
        hudToggleBtn.setAttribute("aria-expanded", hudMobCollapsed ? "false" : "true");
        hudToggleBtn.textContent = hudMobCollapsed ? "HUD" : "HIDE HUD";
      }
      if (hudMobCollapsed) return;
    } else {
      document.documentElement.classList.remove("bs-hud-mob-collapsed");
    }

    var bottomBase = width <= 680 ? 44 : 12;
    var left = hudCache.left.filter(function (el) { return isHudCandidate(el, width, height); });
    var right = hudCache.right.filter(function (el) { return isHudCandidate(el, width, height); });

    var lRects = left.map(function (el) { return el.getBoundingClientRect(); });
    var rRects = right.map(function (el) { return el.getBoundingClientRect(); });
    var rightBaseBottom = bottomBase;

    if (left.length > 0) {
      if (width > 680) {
        var xCursor = edge;
        var yCursor = bottomBase;
        var rowMaxH = 0;
        for (var i = 0; i < left.length; i++) {
          var lw = Math.ceil(lRects[i].width);
          var lh = Math.ceil(lRects[i].height);
          if (i > 0 && (xCursor + lw > width * 0.46)) {
            xCursor = edge;
            yCursor += rowMaxH + gapY;
            rowMaxH = 0;
          }
          setHudProp(left[i], "top", "auto");
          setHudProp(left[i], "right", "auto");
          setHudProp(left[i], "margin", "0");
          setHudProp(left[i], "left", xCursor + "px");
          setHudProp(left[i], "bottom", yCursor + "px");
          xCursor += lw + gapX;
          if (lh > rowMaxH) rowMaxH = lh;
        }
      } else {
        var ly = bottomBase;
        for (var li = 0; li < left.length; li++) {
          var mlw = Math.ceil(lRects[li].width);
          var mlh = Math.ceil(lRects[li].height);
          setHudProp(left[li], "top", "auto");
          setHudProp(left[li], "right", "auto");
          setHudProp(left[li], "margin", "0");
          setHudProp(left[li], "left", edge + "px");
          setHudProp(left[li], "bottom", ly + "px");
          ly += mlh + gapY;
          if (mlw > width * 0.56 && ly > rightBaseBottom) {
            rightBaseBottom = ly;
          }
        }
      }
    }

    if (right.length > 0) {
      if (width >= 768) {
        var pairOnBottom = false;
        if (right.length >= 2 && rightPriority(right[0]) === 10 && rightPriority(right[1]) === 20) {
          var w0 = Math.ceil(rRects[0].width);
          var w1 = Math.ceil(rRects[1].width);
          if ((edge + w0 + gapX + w1) <= width * 0.48) pairOnBottom = true;
        }

        var ry = rightBaseBottom;
        var startIdx = 0;
        if (pairOnBottom) {
          var rw0 = Math.ceil(rRects[0].width);
          var rh0 = Math.ceil(rRects[0].height);
          var rh1 = Math.ceil(rRects[1].height);

          setHudProp(right[0], "top", "auto");
          setHudProp(right[0], "left", "auto");
          setHudProp(right[0], "margin", "0");
          setHudProp(right[0], "right", edge + "px");
          setHudProp(right[0], "bottom", ry + "px");

          setHudProp(right[1], "top", "auto");
          setHudProp(right[1], "left", "auto");
          setHudProp(right[1], "margin", "0");
          setHudProp(right[1], "right", (edge + rw0 + gapX) + "px");
          setHudProp(right[1], "bottom", ry + "px");

          ry += Math.max(rh0, rh1) + gapY;
          startIdx = 2;
        }

        for (var ri = startIdx; ri < right.length; ri++) {
          var rh = Math.ceil(rRects[ri].height);
          setHudProp(right[ri], "top", "auto");
          setHudProp(right[ri], "left", "auto");
          setHudProp(right[ri], "margin", "0");
          setHudProp(right[ri], "right", edge + "px");
          setHudProp(right[ri], "bottom", ry + "px");
          ry += rh + gapY;
        }
      } else {
        var mry = rightBaseBottom;
        for (var mri = 0; mri < right.length; mri++) {
          var mrh = Math.ceil(rRects[mri].height);
          setHudProp(right[mri], "top", "auto");
          setHudProp(right[mri], "left", "auto");
          setHudProp(right[mri], "margin", "0");
          setHudProp(right[mri], "right", edge + "px");
          setHudProp(right[mri], "bottom", mry + "px");
          mry += mrh + gapY;
        }
      }
    }
  }

  /* --- MOBILE OVERFLOW GUARD --- */
  function clearOverrides() {
    for (var i = appliedEls.length - 1; i >= 0; i--) {
      var rec = appliedEls[i];
      try {
        if (!rec.el || !rec.el.style) continue;
        if (rec.prev === "") rec.el.style.removeProperty(rec.prop);
        else rec.el.style.setProperty(rec.prop, rec.prev, rec.prio || "");
      } catch (e) {}
    }
    appliedEls = [];
    if (origBodyPadTop !== null && document.body) {
      document.body.style.paddingTop = origBodyPadTop;
      origBodyPadTop = null;
    }
  }

  function setImp(el, prop, val) {
    if (!el || !el.style) return;
    var cur = el.style.getPropertyValue(prop);
    var curPrio = el.style.getPropertyPriority(prop);
    if (cur === val && curPrio === "important") return;
    appliedEls.push({ el: el, prop: prop, prev: cur, prio: curPrio });
    el.style.setProperty(prop, val, "important");
  }

  function adjustBodyTopForFixedHeader(width) {
    var spacer = document.getElementById("bs-nav-spacer");
    if (spacer && isVisible(spacer) && spacer.getBoundingClientRect().height >= 20) return;
    var hosts = document.querySelectorAll(".bs-mnav-host");
    var maxH = 0;
    for (var i = 0; i < hosts.length; i++) {
      var h = hosts[i];
      if (h.classList.contains("bs-mnav-open")) return;
      var cs = window.getComputedStyle(h);
      if (cs.position === "fixed") {
        var r = h.getBoundingClientRect();
        if (r.top <= 16 && r.width >= width * 0.6 && r.height > maxH) maxH = r.height;
      }
    }
    if (maxH > 0 && document.body) {
      if (origBodyPadTop === null) origBodyPadTop = document.body.style.paddingTop;
      document.body.style.paddingTop = Math.ceil(maxH + 6) + "px";
    }
  }

  function fixOverflowing(width) {
    var all = document.body ? document.body.querySelectorAll("*") : [];
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      if (!el || el.nodeType !== 1) continue;
      var t = el.tagName;
      if (t === "HTML" || t === "HEAD" || t === "SCRIPT" || t === "STYLE" || t === "META" || t === "LINK" || t === "SVG" || t === "PATH") continue;
      if (el.id === "bs-p4-cs-fab" || el.id === "bs-p4-cs-bg" || el.id === "bs-p4-cs" || el.id === "bs-hud-mob-toggle") continue;
      if (el.closest && (el.closest(".bs-mnav-host") || el.closest("#bs-p4-cs-bg") || el.closest("#bs-ws-output-overlay") || el.closest("#bs-ws-diag-overlay") || el.closest("[data-bs-editor='1']") || el.closest(".CodeMirror") || el.closest("svg") || el.closest("pre") || el.closest("table"))) continue;
      if (!isVisible(el)) continue;

      var r = el.getBoundingClientRect();
      if (r.width <= width && r.right <= width + 2) continue;

      var cs = window.getComputedStyle(el);
      if (cs.position === "fixed" && r.width <= width + 2) continue;
      if (el.tagName === "CANVAS" && cs.position === "fixed") continue;
      if (cs.overflowX === "auto" || cs.overflowX === "scroll") continue;

      if (t === "TABLE") {
        setImp(el, "display", "block");
        setImp(el, "max-width", "100%");
        setImp(el, "overflow-x", "auto");
      } else if (t === "PRE") {
        setImp(el, "max-width", "100%");
        setImp(el, "overflow-x", "auto");
        setImp(el, "white-space", "pre-wrap");
        setImp(el, "word-break", "break-word");
      } else if ((t === "INPUT" || t === "SELECT" || t === "TEXTAREA") && cs.position !== "absolute") {
        setImp(el, "width", "100%");
        setImp(el, "max-width", "100%");
        setImp(el, "min-width", "0");
      } else if (cs.display === "grid" || cs.display === "inline-grid") {
        setImp(el, "grid-template-columns", "minmax(0, 1fr)");
        setImp(el, "max-width", "100%");
        setImp(el, "min-width", "0");
      } else if (cs.display === "flex" || cs.display === "inline-flex") {
        setImp(el, "flex-wrap", "wrap");
        setImp(el, "max-width", "100%");
        setImp(el, "min-width", "0");
      } else if (r.width > width) {
        setImp(el, "max-width", "100%");
        setImp(el, "min-width", "0");
        setImp(el, "box-sizing", "border-box");
      }
    }
  }

  function runPass(forceHudScan) {
    if (running || !document.body) return;
    running = true;
    try {
      setupMobileMenus();
      tagCodeEditors();
      clearOverrides();
      if (!isMobile(900)) {
        closeAllMenus();
      } else {
        var width = vw();
        adjustBodyTopForFixedHeader(width);
        fixOverflowing(width);
      }
      applyCornerHudLayout(!!forceHudScan);
    } catch (e) {
    } finally {
      running = false;
    }
  }

  function scheduleRun(ms, forceHudScan) {
    clearTimeout(timer);
    timer = setTimeout(function () { runPass(forceHudScan); }, typeof ms === "number" ? ms : 140);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { scheduleRun(40, true); });
  } else {
    scheduleRun(40, true);
  }
  window.addEventListener("load", function () {
    scheduleRun(180, true);
    setTimeout(function () { runPass(true); }, 700);
    setTimeout(function () { runPass(true); }, 1800);
    setTimeout(function () { runPass(true); }, 3200);
  });
  window.addEventListener("resize", function () { scheduleRun(140, true); });
  window.addEventListener("orientationchange", function () { scheduleRun(200, true); });
  setInterval(function () {
    if (!running && document.body && !document.hidden) {
      applyCornerHudLayout(false);
    }
  }, 1500);
})();