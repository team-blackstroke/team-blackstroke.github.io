/* BlackStroke v5 - Runtime Mobile Overflow & Navbar Guard */
(function () {
  "use strict";

  var origBodyPadTop = null;
  var origBodyPadBot = null;
  var appliedEls = [];
  var running = false;
  var timer = null;

  function isMobile(bp) {
    return (window.innerWidth || document.documentElement.clientWidth || 1024) <= (bp || 900);
  }

  function vw() {
    return document.documentElement.clientWidth || window.innerWidth || 360;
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
    if (origBodyPadBot !== null && document.body) {
      document.body.style.paddingBottom = origBodyPadBot;
      origBodyPadBot = null;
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

  function isVisible(el) {
    if (!el || !el.getBoundingClientRect) return false;
    var cs = window.getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity) === 0) return false;
    var r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }

  function skipEl(el) {
    if (!el || el.nodeType !== 1) return true;
    var t = el.tagName;
    if (t === "HTML" || t === "HEAD" || t === "SCRIPT" || t === "STYLE" || t === "META" || t === "LINK" || t === "TITLE" || t === "BR" || t === "OPTION") return true;
    if (t === "SVG" || t === "PATH" || t === "CIRCLE" || t === "RECT" || t === "LINE" || t === "POLYGON" || t === "G") return true;
    if (el.id === "bs-p4-cs-fab" || el.id === "bs-p4-cs-bg" || el.id === "bs-p4-cs") return true;
    if (el.closest && (el.closest("#bs-p4-cs-bg") || el.closest(".CodeMirror") || el.closest("svg"))) return true;
    return false;
  }

  function fixNavbars(width) {
    var bars = document.querySelectorAll("header, nav, .navbar, .nav-bar, .nav, .site-nav, .main-nav, .top-nav, .topbar, .top-bar, .site-header, #navbar, #header");
    var maxFixedTopH = 0;

    for (var i = 0; i < bars.length; i++) {
      var bar = bars[i];
      if (!isVisible(bar)) continue;
      var cs = window.getComputedStyle(bar);

      if (cs.position === "fixed" || cs.position === "sticky") {
        var r0 = bar.getBoundingClientRect();
        if (r0.top <= 12 && r0.width >= width * 0.6) {
          setImp(bar, "left", "0");
          setImp(bar, "right", "0");
          setImp(bar, "width", "100%");
          setImp(bar, "max-width", "100vw");
        }
      }

      if (cs.display === "flex" || cs.display === "inline-flex") {
        setImp(bar, "flex-wrap", "wrap");
      }
      setImp(bar, "height", "auto");
      setImp(bar, "max-height", "none");
      setImp(bar, "max-width", "100%");
      setImp(bar, "box-sizing", "border-box");

      if (bar.scrollWidth > bar.clientWidth + 2 || bar.getBoundingClientRect().right > width + 2) {
        var inner = bar.querySelectorAll("div, ul, nav, .nav-links, .nav-items, .nav-actions, .nav-group");
        for (var k = 0; k < inner.length; k++) {
          var kid = inner[k];
          if (!isVisible(kid)) continue;
          var kcs = window.getComputedStyle(kid);
          if (kcs.position === "absolute" || kcs.position === "fixed") continue;
          if (kcs.display === "flex" || kcs.display === "inline-flex") {
            setImp(kid, "flex-wrap", "wrap");
            setImp(kid, "max-width", "100%");
            setImp(kid, "min-width", "0");
            setImp(kid, "height", "auto");
          }
          if (kid.scrollWidth > width - 8) {
            setImp(kid, "width", "100%");
            setImp(kid, "max-width", "100%");
          }
        }
      }

      if (cs.position === "fixed") {
        var r1 = bar.getBoundingClientRect();
        if (r1.top <= 12 && r1.width >= width * 0.6 && r1.height < width * 0.75) {
          if (r1.height > maxFixedTopH) maxFixedTopH = r1.height;
        }
      }
    }

    if (maxFixedTopH > 0) {
      var curPt = parseFloat(window.getComputedStyle(document.body).paddingTop) || 0;
      if (curPt < maxFixedTopH) {
        if (origBodyPadTop === null) origBodyPadTop = document.body.style.paddingTop;
        document.body.style.paddingTop = Math.ceil(maxFixedTopH + 6) + "px";
      }
    }
  }

  function fixOverflowing(width) {
    var all = document.body ? document.body.querySelectorAll("*") : [];
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      if (skipEl(el) || !isVisible(el)) continue;

      var r = el.getBoundingClientRect();
      if (r.width <= width && r.right <= width + 2) continue;

      var cs = window.getComputedStyle(el);
      if (cs.position === "fixed" && r.width <= width + 2) continue;
      if (el.tagName === "CANVAS" && cs.position === "fixed") continue;
      if (cs.overflowX === "auto" || cs.overflowX === "scroll") continue;
      if (el.closest && el.closest("pre, table")) continue;

      if (el.tagName === "TABLE") {
        setImp(el, "display", "block");
        setImp(el, "max-width", "100%");
        setImp(el, "overflow-x", "auto");
      } else if (el.tagName === "PRE") {
        setImp(el, "max-width", "100%");
        setImp(el, "overflow-x", "auto");
        setImp(el, "white-space", "pre-wrap");
        setImp(el, "word-break", "break-word");
      } else if (el.tagName === "INPUT" || el.tagName === "SELECT" || el.tagName === "TEXTAREA") {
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
      clearOverrides();
      if (!isMobile(900)) return;
      var width = vw();

      var fab = document.getElementById("bs-p4-cs-fab");
      if (fab && isVisible(fab)) {
        var curPb = parseFloat(window.getComputedStyle(document.body).paddingBottom) || 0;
        if (curPb < 68) {
          if (origBodyPadBot === null) origBodyPadBot = document.body.style.paddingBottom;
          document.body.style.paddingBottom = "72px";
        }
      }

      fixNavbars(width);
      fixOverflowing(width);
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
    document.addEventListener("DOMContentLoaded", function () { scheduleRun(60); });
  } else {
    scheduleRun(60);
  }
  window.addEventListener("load", function () { scheduleRun(250); setTimeout(runPass, 900); });
  window.addEventListener("resize", function () { scheduleRun(180); });
  window.addEventListener("orientationchange", function () { scheduleRun(220); });

  document.addEventListener("click", function (e) {
    if (!isMobile(900)) return;
    if (e.target && e.target.closest && e.target.closest("button, a, [data-p4-tab], [data-p4-pick], .tab")) {
      scheduleRun(200);
    }
  }, true);
})();