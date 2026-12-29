/* ==========================================================================
   BLACK STROKE v5.2 — 60 FPS TURBO ENGINE (v3)
   Modes: "on" (default Turbo), "ultra" (no shadows/HUD fx), "max" (freeze anims), "off"
   ========================================================================== */
(function () {
  "use strict";

  var KEY = "bs_v5_turbo";
  var KF_ID = "bs-v5-turbo-kf";
  var HEAVY_KF =
    "@keyframes bs4GridDrift { from {} to {} }\n" +
    "@keyframes bs4RadarSweep { from {} to {} }\n" +
    "@keyframes bs4BorderSweep { from {} to {} }\n" +
    "@keyframes bs4SheenText { from {} to {} }\n" +
    "@keyframes bs4ChromaPulse { from {} to {} }\n" +
    "@keyframes bs4RadarPulse { from {} to {} }\n" +
    "@keyframes bs4AvatarScan { from {} to {} }\n" +
    "@keyframes bs4Blink { from {} to {} }\n" +
    "@keyframes bs4SpinCW { from {} to {} }\n" +
    "@keyframes bs4SpinCCW { from {} to {} }\n";

  function readMode() {
    try {
      var v = localStorage.getItem(KEY);
      if (v === "0" || v === "off") return "off";
      if (v === "ultra" || v === "max") return v;
    } catch (e) {}
    return "on";
  }

  var mode = readMode();

  function syncKfStyle(reappend) {
    var head = document.head || document.getElementsByTagName("head")[0];
    if (!head) return;
    var st = document.getElementById(KF_ID);
    if (mode === "off") {
      if (st) st.disabled = true;
      return;
    }
    if (!st) {
      st = document.createElement("style");
      st.id = KF_ID;
      st.textContent = HEAVY_KF;
      head.appendChild(st);
    } else {
      st.textContent = HEAVY_KF;
      st.disabled = false;
      if (reappend && head.lastElementChild !== st) {
        head.appendChild(st);
      }
    }
  }

  function syncClass(reappend) {
    var root = document.documentElement;
    root.classList.toggle("bs-perf-turbo", mode !== "off");
    root.classList.toggle("bs-perf-ultra", mode === "ultra" || mode === "max");
    root.classList.toggle("bs-perf-max", mode === "max");
    syncKfStyle(reappend);
  }

  function setMode(next) {
    mode = (next === "off" || next === "ultra" || next === "max") ? next : "on";
    try { localStorage.setItem(KEY, mode === "off" ? "0" : mode); } catch (e) {}
    syncClass(true);
  }

  syncClass(false);

  // Neutralize slow Gaussian shadowBlur on large background canvases
  try {
    var proto = window.CanvasRenderingContext2D && window.CanvasRenderingContext2D.prototype;
    if (proto) {
      var desc = Object.getOwnPropertyDescriptor(proto, "shadowBlur");
      if (desc && desc.set && desc.configurable) {
        Object.defineProperty(proto, "shadowBlur", {
          configurable: true,
          enumerable: desc.enumerable,
          get: function () { return desc.get ? desc.get.call(this) : 0; },
          set: function (v) {
            if (mode !== "off" && this.canvas && this.canvas.width >= 500 && this.canvas.height >= 300) {
              return desc.set.call(this, 0);
            }
            return desc.set.call(this, v);
          }
        });
      }
    }
  } catch (e) {}

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { syncClass(true); });
  }
  window.addEventListener("load", function () { syncClass(true); });

  var retries = 0;
  function bindTerm() {
    var b = window.BS5;
    if (!b || !b.term || typeof b.term.registerCmd !== "function") {
      if (retries < 30) { retries++; setTimeout(bindTerm, 150); }
      return;
    }
    b.term.registerCmd("perf", "Set FPS mode: perf [on|ultra|max|off]", function (args) {
      var a = (args && args[0] ? args[0].toLowerCase() : "");
      if (a === "on" || a === "turbo") setMode("on");
      else if (a === "ultra") setMode("ultra");
      else if (a === "max" || a === "freeze") setMode("max");
      else if (a === "off" || a === "full") setMode("off");
      else setMode(mode === "off" ? "on" : "off");

      var label = mode === "max"   ? "MAX (no shadows/HUD fx + all CSS anims frozen)" :
                  mode === "ultra" ? "ULTRA (no shadows/HUD overlays + heavy anims off)" :
                  mode === "on"    ? "ON (no blur/filter/fixed-bg/spin/blink loops)" :
                                     "OFF (full legacy FX)";
      b.term.print("TURBO MODE: " + label, mode === "off" ? "t-warn" : "t-ok");
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { setTimeout(bindTerm, 120); });
  } else {
    setTimeout(bindTerm, 120);
  }

  window.BS5 = window.BS5 || {};
  window.BS5.perf = {
    getMode: function () { return mode; },
    setMode: setMode,
    isTurbo: function () { return mode !== "off"; },
    setTurbo: function (on) { setMode(on ? "on" : "off"); }
  };
})();