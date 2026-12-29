/* BLACK STROKE v5 — Hide startup PHASE / version toast notifications only */
(function () {
  "use strict";

  var BOOT_RX  = /(?:PHASE\s*(?:\d+|[IVX]+)\s*(?:\/\/|[:\-–—|·•])\s*[A-Z0-9][A-Z0-9 _.-]{0,40}|V\d+(?:\.\d+)?\s*(?:\/\/|[:\-–—|·•])\s*(?:TURBO\s*)?(?:ONLINE|READY|ACTIVE|LIVE|LOADED))/i;
  var STACK_RX = /(?:^|[\s_-])(stack|tray|dock|zone|list|toasts|notifs|notifications|toast-container|toast-wrap|toast-root|notif-container|notif-wrap)(?:$|[\s_-])/i;

  function identOf(el) {
    return (el.id || "") + " " + (typeof el.className === "string" ? el.className : "");
  }

  function isProtected(el) {
    if (!el || el.nodeType !== 1) return true;
    var tag = el.tagName;
    if (tag === "HTML" || tag === "BODY" || tag === "HEAD" || tag === "MAIN" || tag === "HEADER" || tag === "NAV" || tag === "FOOTER" || tag === "SCRIPT" || tag === "STYLE") return true;
    if (el.id === "bs-labs-root" || el.id === "siteHeader") return true;
    if (el.closest && el.closest("#bs-labs-root, #siteHeader, main, header, nav, footer")) return true;
    if (el.querySelector && el.querySelector("main, header, nav, footer, #bs-labs-root, #siteHeader, input, textarea, select, form")) return true;
    return false;
  }

  function isInFloatingToast(el) {
    var cur = el;
    while (cur && cur !== document.body && cur !== document.documentElement) {
      if (/(?:toast|notif|snackbar)/i.test(identOf(cur))) return true;
      try {
        var pos = window.getComputedStyle(cur).position;
        if (pos === "fixed" || pos === "sticky") return true;
      } catch (e) {}
      cur = cur.parentElement;
    }
    return false;
  }

  function countDirectToastChildren(el) {
    var cnt = 0;
    if (!el || !el.children) return 0;
    for (var i = 0; i < el.children.length; i++) {
      if (BOOT_RX.test((el.children[i].textContent || "").trim())) cnt++;
    }
    return cnt;
  }

  function isInCardStack(el) {
    var p = el.parentElement;
    if (!p) return false;
    if (STACK_RX.test(identOf(p))) return true;
    var elId = identOf(el).trim();
    for (var i = 0; i < p.children.length; i++) {
      var sib = p.children[i];
      if (sib === el) continue;
      if (sib.tagName === el.tagName && elId && identOf(sib).trim() === elId && (sib.textContent || "").trim()) {
        return true;
      }
    }
    return false;
  }

  function hideCardFor(node) {
    var cur = node && node.nodeType === 1 ? node : (node ? node.parentElement : null);
    if (!cur || isProtected(cur) || !isInFloatingToast(cur)) return;

    var target = null;
    while (cur && !isProtected(cur)) {
      if (STACK_RX.test(identOf(cur))) break;
      if (cur.children && cur.children.length >= 2 && countDirectToastChildren(cur) >= 2) break;

      var txt = (cur.textContent || "").trim();
      if (txt && txt.length <= 260 && BOOT_RX.test(txt)) {
        target = cur;
        if (isInCardStack(cur)) break;
        var par = cur.parentElement;
        if (!par || par === document.body || par === document.documentElement) break;
        try {
          if (window.getComputedStyle(par).position === "fixed" && par.parentElement === document.body) {
            var pId = identOf(par);
            if (STACK_RX.test(pId) || par.children.length >= 2 || !/(?:toast|notif)/i.test(pId)) {
              break;
            }
          }
        } catch (e) {}
      } else {
        break;
      }
      cur = cur.parentElement;
    }

    if (target && !target.getAttribute("data-bs-boot-muted")) {
      target.setAttribute("data-bs-boot-muted", "1");
      target.style.setProperty("display", "none", "important");
      target.style.setProperty("pointer-events", "none", "important");
    }
  }

  function scanRoot(root) {
    if (!root || root.nodeType !== 1 || isProtected(root)) return;
    if (root.querySelectorAll) {
      var nodes = root.querySelectorAll("div, p, span, b, strong, small, h3, h4, aside, section");
      for (var i = 0; i < nodes.length; i++) {
        var el = nodes[i];
        if (!el.getAttribute("data-bs-boot-muted") && !isProtected(el) && isInFloatingToast(el)) {
          var t = (el.textContent || "").trim();
          if (t && t.length <= 260 && BOOT_RX.test(t) && countDirectToastChildren(el) < 2) {
            hideCardFor(el);
          }
        }
      }
    }
    if (!root.getAttribute("data-bs-boot-muted") && isInFloatingToast(root) && !STACK_RX.test(identOf(root))) {
      var rt = (root.textContent || "").trim();
      if (rt && rt.length <= 260 && BOOT_RX.test(rt) && countDirectToastChildren(root) < 2) {
        hideCardFor(root);
      }
    }
  }

  function sweep() { if (document.body) scanRoot(document.body); }

  var obs = new MutationObserver(function (mutations) {
    for (var i = 0; i < mutations.length; i++) {
      var m = mutations[i];
      if (m.type === "characterData") {
        if (BOOT_RX.test(m.target.nodeValue || "")) hideCardFor(m.target);
        continue;
      }
      var added = m.addedNodes;
      for (var j = 0; j < added.length; j++) {
        var n = added[j];
        if (n.nodeType === 1) scanRoot(n);
        else if (n.nodeType === 3 && BOOT_RX.test(n.nodeValue || "")) hideCardFor(n);
      }
    }
  });

  obs.observe(document.documentElement, { childList: true, subtree: true, characterData: true });

  sweep();
  document.addEventListener("DOMContentLoaded", sweep);
  window.addEventListener("load", function () {
    sweep();
    setTimeout(sweep, 150);
    setTimeout(sweep, 600);
    setTimeout(sweep, 1500);
  });
})();