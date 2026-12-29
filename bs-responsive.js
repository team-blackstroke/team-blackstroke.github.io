/* BlackStroke v5 - Mobile Hamburger Menu + Runtime Overflow & FAB Guard */
(function () {
  "use strict";

  var origBodyPadTop = null;
  var appliedEls = [];
  var running = false;
  var timer = null;
  var globalListenersBound = false;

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
        var bar = openBars[i];
        if (!bar.contains(e.target)) {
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
    if (bar.closest && bar.closest(".bs-mnav-host")) return;
    if (bar.closest && bar.closest("#bs-p4-deck, #bs-p4-cs-bg, footer, .footer")) return;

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
    if (spacer && isVisible(spacer) && spacer.getBoundingClientRect().height >= 20) {
      return;
    }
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

  function avoidFabCollision() {
    var fab = document.getElementById("bs-p4-cs-fab");
    if (!fab || !isVisible(fab)) return;
    fab.style.removeProperty("bottom");
    if (!isMobile(768)) return;

    var viewH = vh();
    var liftBottom = 12;
    var fixedEls = document.querySelectorAll("div, nav, section, aside, button, a, footer");

    for (var pass = 0; pass < 5; pass++) {
      fab.style.setProperty("bottom", liftBottom + "px", "important");
      var fr = fab.getBoundingClientRect();
      var moved = false;

      for (var i = 0; i < fixedEls.length; i++) {
        var el = fixedEls[i];
        if (el === fab || fab.contains(el) || el.contains(fab)) continue;
        if (el.id === "bs-p4-cs-bg" || el.id === "bs-p4-cs" || el.id === "siteHeader") continue;
        if (el.classList && el.classList.contains("bs-mnav-host")) continue;
        var cs = window.getComputedStyle(el);
        if (cs.position !== "fixed" || cs.display === "none" || cs.visibility === "hidden") continue;
        var er = el.getBoundingClientRect();
        if (er.width === 0 || er.height === 0 || er.height > 200) continue;
        if (er.bottom < viewH - 220 || er.top > viewH) continue;
        var xOverlap = er.right > (fr.left - 6) && er.left < (fr.right + 6);
        var yOverlap = er.top < (fr.bottom + 6) && er.bottom > (fr.top - 6);
        if (xOverlap && yOverlap) {
          var needed = Math.ceil(viewH - er.top + 8);
          if (needed > liftBottom && needed < viewH * 0.45) {
            liftBottom = needed;
            moved = true;
          }
        }
      }
      if (!moved) break;
    }
  }

  function fixOverflowing(width) {
    var all = document.body ? document.body.querySelectorAll("*") : [];
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      if (!el || el.nodeType !== 1) continue;
      var t = el.tagName;
      if (t === "HTML" || t === "HEAD" || t === "SCRIPT" || t === "STYLE" || t === "META" || t === "LINK" || t === "SVG" || t === "PATH") continue;
      if (el.id === "bs-p4-cs-fab" || el.id === "bs-p4-cs-bg" || el.id === "bs-p4-cs") continue;
      if (el.closest && (el.closest(".bs-mnav-host") || el.closest("#bs-p4-cs-bg") || el.closest(".CodeMirror") || el.closest("svg") || el.closest("pre") || el.closest("table"))) continue;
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
      } else if (t === "INPUT" || t === "SELECT" || t === "TEXTAREA") {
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

  function runPass() {
    if (running || !document.body) return;
    running = true;
    try {
      setupMobileMenus();
      clearOverrides();
      if (!isMobile(900)) {
        closeAllMenus();
        avoidFabCollision();
        return;
      }
      var width = vw();
      adjustBodyTopForFixedHeader(width);
      fixOverflowing(width);
      avoidFabCollision();
    } catch (e) {
    } finally {
      running = false;
    }
  }

  function scheduleRun(ms) {
    clearTimeout(timer);
    timer = setTimeout(runPass, typeof ms === "number" ? ms : 140);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { scheduleRun(40); });
  } else {
    scheduleRun(40);
  }
  window.addEventListener("load", function () { scheduleRun(200); setTimeout(runPass, 850); });
  window.addEventListener("resize", function () { scheduleRun(150); });
  window.addEventListener("orientationchange", function () { scheduleRun(200); });
})();