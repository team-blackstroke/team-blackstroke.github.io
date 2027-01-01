/* ==========================================================================
   BLACK STROKE v5 — COMPILER TOOLBAR WRAP & DSA FIX (v2)
   Finds DSA / Format / Library / Notes directly and wraps their LCA row.
   ========================================================================== */
(function () {
  "use strict";

  var menuRe = /(dropdown-menu|drop-menu|dd-menu|sub-?menu|popover|popup|modal|dialog|tooltip|drawer|overlay|listbox|\bmenu\b)/i;
  var didToast = false;

  function normTxt(el) {
    return (el.textContent || "").replace(/\s+/g, " ").trim();
  }

  function isMenuPopup(el) {
    if (!el) return false;
    var cls = typeof el.className === "string" ? el.className : "";
    if (menuRe.test(cls)) return true;
    var cs = window.getComputedStyle(el);
    return cs.display === "none" || cs.position === "absolute" || cs.position === "fixed";
  }

  function findCtrl(regex, maxLen) {
    var nodes = Array.from(document.querySelectorAll("button, summary, a, [role='button'], select"));
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (el.closest(".dropdown-menu, .dd-menu, [role='menu'], [role='listbox']")) continue;
      var t = normTxt(el);
      if (maxLen && t.length > maxLen) continue;
      if (!regex.test(t)) continue;
      var r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) return el;
    }
    return null;
  }

  function findLCA(els) {
    var valid = els.filter(Boolean);
    if (valid.length < 2) return null;
    var cur = valid[0];
    while (cur && cur !== document.body && cur !== document.documentElement) {
      if (valid.every(function (el) { return cur.contains(el); })) return cur;
      cur = cur.parentElement;
    }
    return null;
  }

  function imp(el, prop, val) {
    el.style.setProperty(prop, val, "important");
  }

  function forceBtn(el, isDsa) {
    el.classList.add("bs-fix-btn");
    if (isDsa) el.classList.add("bs-fix-dsa");
    imp(el, "display", "inline-flex");
    imp(el, "flex-direction", "row");
    imp(el, "flex-wrap", "nowrap");
    imp(el, "align-items", "center");
    imp(el, "justify-content", "center");
    imp(el, "gap", "4px");
    imp(el, "white-space", "nowrap");
    imp(el, "width", "auto");
    imp(el, "min-width", "0");
    imp(el, "max-width", "none");
    imp(el, "height", "26px");
    imp(el, "min-height", "26px");
    imp(el, "max-height", "26px");
    imp(el, "padding", "0 7px");
    imp(el, "line-height", "1");
    imp(el, "flex", "0 0 auto");
    imp(el, "margin", "0");
    imp(el, "box-sizing", "border-box");

    Array.from(el.children).forEach(function (ch) {
      if (ch.tagName === "BR") { imp(ch, "display", "none"); return; }
      imp(ch, "display", "inline-flex");
      imp(ch, "align-items", "center");
      imp(ch, "white-space", "nowrap");
      imp(ch, "width", "auto");
      imp(ch, "margin", "0");
      imp(ch, "line-height", "1");
      imp(ch, "position", "static");
    });
  }

  function styleContainer(bar, isLang) {
    bar.classList.add(isLang ? "bs-fix-langbar" : "bs-fix-toolbar");
    imp(bar, "display", "flex");
    imp(bar, "flex-wrap", "wrap");
    imp(bar, "align-items", "center");
    imp(bar, "justify-content", "flex-start");
    imp(bar, "gap", "5px");
    imp(bar, "row-gap", "6px");
    imp(bar, "width", "100%");
    imp(bar, "max-width", "100%");
    imp(bar, "height", "auto");
    imp(bar, "min-height", "0");
    imp(bar, "max-height", "none");
    imp(bar, "overflow", "visible");
    imp(bar, "box-sizing", "border-box");

    var p = bar.parentElement;
    var steps = 0;
    while (p && p !== document.body && steps < 3) {
      var rect = p.getBoundingClientRect();
      if (rect.height > 0 && rect.height < 140) {
        p.classList.add("bs-fix-barwrap");
        imp(p, "height", "auto");
        imp(p, "max-height", "none");
        imp(p, "overflow", "visible");
        imp(p, "width", "100%");
        imp(p, "max-width", "100%");
      } else {
        break;
      }
      p = p.parentElement;
      steps++;
    }
  }

  function walkAndTag(parent, bDsa) {
    Array.from(parent.children).forEach(function (ch) {
      if (ch.tagName === "SCRIPT" || ch.tagName === "STYLE") return;
      if (isMenuPopup(ch)) return;
      if (/^(BUTTON|SELECT|A|SUMMARY)$/.test(ch.tagName) || ch.getAttribute("role") === "button") {
        forceBtn(ch, ch === bDsa || /^dsa\b/i.test(normTxt(ch)));
        return;
      }
      if (/^(DIV|SPAN|DETAILS|LABEL)$/.test(ch.tagName)) {
        var directKids = Array.from(ch.children).filter(function (s) { return !isMenuPopup(s); });
        if (directKids.length === 1 && /^(BUTTON|SELECT|A|SUMMARY)$/.test(directKids[0].tagName)) {
          ch.classList.add("bs-fix-dd");
          imp(ch, "display", "inline-flex");
          imp(ch, "flex-wrap", "nowrap");
          imp(ch, "align-items", "center");
          imp(ch, "width", "auto");
          imp(ch, "height", "auto");
          imp(ch, "overflow", "visible");
          imp(ch, "flex", "0 0 auto");
          imp(ch, "margin", "0");
          walkAndTag(ch, bDsa);
        } else if (directKids.length > 0 && ch.querySelector("button, select, a, summary")) {
          ch.classList.add("bs-fix-group");
          imp(ch, "display", "inline-flex");
          imp(ch, "flex-wrap", "wrap");
          imp(ch, "align-items", "center");
          imp(ch, "gap", "5px");
          imp(ch, "width", "auto");
          imp(ch, "max-width", "100%");
          imp(ch, "height", "auto");
          imp(ch, "overflow", "visible");
          imp(ch, "margin", "0");
          walkAndTag(ch, bDsa);
        }
      }
    });
  }

  function applyFix() {
    var bDsa   = findCtrl(/^dsa\b/i, 16);
    var bFmt   = findCtrl(/^format$/i, 12);
    var bLib   = findCtrl(/^library$/i, 12);
    var bNotes = findCtrl(/^notes$/i, 12);

    var bCpp  = findCtrl(/^c\+\+$/i, 8);
    var bPy   = findCtrl(/^python$/i, 10);
    var bKali = findCtrl(/^kali$/i, 8);

    var langBar = findLCA([bCpp, bPy, bKali]);
    if (langBar && langBar.getBoundingClientRect().height < 140) {
      styleContainer(langBar, true);
    }

    var toolBar = findLCA([bDsa, bFmt, bLib, bNotes]);
    if (!toolBar) toolBar = findLCA([bFmt, bLib, bNotes]);

    var maxTBH = (window.innerWidth <= 900) ? 520 : 280;
    if (toolBar && toolBar.getBoundingClientRect().height < maxTBH) {
      styleContainer(toolBar, false);
      walkAndTag(toolBar, bDsa);
      if (bDsa) forceBtn(bDsa, true);

      var btnCount = toolBar.querySelectorAll("button, select, summary").length;
      if (!didToast && window.BS5 && window.BS5.toast) {
        didToast = true;
        window.BS5.toast("TOOLBAR // FITTED", "Wrapped row & flattened DSA (" + btnCount + " controls).", "", 2400);
      }
      return true;
    }
    return false;
  }

  var tries = 0;
  function boot() {
    if (!applyFix() && tries < 10) {
      tries++;
      setTimeout(boot, 180);
    } else if (!didToast && tries >= 10 && window.BS5 && window.BS5.toast) {
      didToast = true;
      if (window.console && console.debug) console.debug("[bs-v5-compiler-fix] Toolbar row not found.");
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { setTimeout(boot, 100); });
  } else {
    setTimeout(boot, 100);
  }
  window.addEventListener("resize", function () { applyFix(); });
})();