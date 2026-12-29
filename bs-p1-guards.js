/* BLACK STROKE v5 — Phase 1 Layout Guards (compiler HUD clearance + navbar clearance) */
(function () {
  "use strict";

  function isLabsPage() {
    return Boolean(document.getElementById("bs-labs-root") || document.getElementById("bs-range-hub") || document.getElementById("bs-range-view"));
  }

  function isCompilerPage() {
    return /(?:^|[\\/])compiler\.html$/i.test(location.pathname || "") || /live compiler/i.test(document.title || "");
  }

  function isVisible(el) {
    if (!el || el.nodeType !== 1) return false;
    var cs = window.getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity) === 0) return false;
    var r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }

  function findFirstFlowTarget(hdr) {
    var m = document.querySelector("main");
    if (m && isVisible(m)) {
      var mp = window.getComputedStyle(m).position;
      if (mp !== "fixed" && mp !== "absolute") return m;
    }
    var cur = hdr.nextElementSibling;
    while (cur) {
      var tag = cur.tagName;
      if (tag !== "SCRIPT" && tag !== "STYLE" && tag !== "CANVAS" && isVisible(cur)) {
        var cp = window.getComputedStyle(cur).position;
        if (cp !== "fixed" && cp !== "absolute" && cur.getBoundingClientRect().height >= 24) {
          return cur;
        }
      }
      cur = cur.nextElementSibling;
    }
    return null;
  }

  /* Task 5: Dynamic navbar clearance on non-labs pages */
  function syncNavClearance() {
    if (isLabsPage() || window.scrollY > 3) return;
    var hdr = document.getElementById("siteHeader") || document.querySelector("header.topbar, header");
    if (!hdr || !isVisible(hdr)) return;
    var pos = window.getComputedStyle(hdr).position;
    if (pos !== "fixed" && pos !== "sticky") return;

    var target = findFirstFlowTarget(hdr);
    if (!target) return;

    if (target.getAttribute("data-bs-orig-pt") === null) {
      target.setAttribute("data-bs-orig-pt", String(parseFloat(window.getComputedStyle(target).paddingTop) || 0));
    }
    var basePt = parseFloat(target.getAttribute("data-bs-orig-pt")) || 0;
    target.style.paddingTop = basePt + "px";

    var navBottom = Math.ceil(hdr.getBoundingClientRect().bottom);
    var tTop = Math.floor(target.getBoundingClientRect().top);
    if (tTop < navBottom + 8) {
      var need = (navBottom + 10) - tTop;
      target.style.setProperty("padding-top", Math.ceil(basePt + need) + "px", "important");
    }
  }

  /* Task 4: Clear floating bottom-right HUD pills over STATIC DIAGNOSTICS in compiler.html */
  function syncCompilerHudGap() {
    if (!isCompilerPage()) return;

    var vw = window.innerWidth;
    var vh = window.innerHeight;
    var hudTop = vh;
    var hudLeft = vw;
    var foundHud = false;

    var all = document.querySelectorAll("body > div, body > aside, body > section, body > button");
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      if (!isVisible(el)) continue;
      var cs = window.getComputedStyle(el);
      if (cs.position !== "fixed") continue;
      var r = el.getBoundingClientRect();
      if (r.right >= vw - 40 && r.bottom >= vh - 190 && r.height < 140 && r.width > 40 && r.width < 360) {
        if (/PS\s*[·•.-]|LVL\s*\d+|OPS/i.test(el.textContent || "")) {
          foundHud = true;
          if (r.top < hudTop) hudTop = r.top;
          if (r.left < hudLeft) hudLeft = r.left;
        }
      }
    }

    var diagHeading = null;
    var hs = document.querySelectorAll("h1, h2, h3, h4, div, span, strong, p");
    for (var j = 0; j < hs.length; j++) {
      var node = hs[j];
      if (node.children.length === 0 && /^STATIC\s+DIAGNOSTICS$/i.test((node.textContent || "").trim())) {
        diagHeading = node;
        break;
      }
    }
    if (!diagHeading) return;

    var card = diagHeading.parentElement;
    while (card && card !== document.body) {
      var cr = card.getBoundingClientRect();
      if (cr.height >= 130 && cr.height < vh - 40 && cr.width < vw * 0.78) {
        break;
      }
      card = card.parentElement;
    }
    if (!card || card === document.body) return;

    /* Reserve bottom scroll clearance on main/body wrapper */
    var mainEl = document.querySelector("main") || document.body;
    if (mainEl.getAttribute("data-bs-orig-pb") === null) {
      mainEl.setAttribute("data-bs-orig-pb", String(parseFloat(window.getComputedStyle(mainEl).paddingBottom) || 0));
    }
    var basePb = parseFloat(mainEl.getAttribute("data-bs-orig-pb")) || 0;
    mainEl.style.paddingBottom = Math.max(basePb, 118) + "px";

    /* Protect inner diagnostics card text from colliding with fixed bottom-right HUD */
    if (card.getAttribute("data-bs-orig-pr") === null) {
      card.setAttribute("data-bs-orig-pr", String(parseFloat(window.getComputedStyle(card).paddingRight) || 0));
    }
    if (card.getAttribute("data-bs-orig-cpb") === null) {
      card.setAttribute("data-bs-orig-cpb", String(parseFloat(window.getComputedStyle(card).paddingBottom) || 0));
    }
    var basePr = parseFloat(card.getAttribute("data-bs-orig-pr")) || 0;
    var baseCpb = parseFloat(card.getAttribute("data-bs-orig-cpb")) || 0;
    card.style.paddingRight = basePr + "px";
    card.style.paddingBottom = Math.max(baseCpb, 24) + "px";

    var cRect = card.getBoundingClientRect();
    if (foundHud && cRect.bottom > hudTop - 6 && cRect.right > hudLeft - 6) {
      var overlapR = Math.min(185, Math.ceil((cRect.right - hudLeft) + 16));
      card.style.paddingRight = Math.max(basePr, overlapR) + "px";
      card.style.paddingBottom = Math.max(baseCpb, Math.min(120, Math.ceil((cRect.bottom - hudTop) + 22))) + "px";
    }
  }

  function applyAll() {
    syncNavClearance();
    syncCompilerHudGap();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", applyAll);
  else applyAll();
  window.addEventListener("load", function () {
    applyAll();
    setTimeout(applyAll, 220);
    setTimeout(applyAll, 700);
  });
  window.addEventListener("resize", applyAll);
})();