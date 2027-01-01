/* BlackStroke v5.5.1 - Dev-C++ & VS Code Smart Braces, Auto-Indent, Tag Close & Enter/Tab Emmet */
(function () {
  "use strict";

  var OPEN_PAIRS = { "{": "}", "(": ")", "[": "]", "\"": "\"", "'": "'", "`": "`" };
  var CLOSE_CHARS = { "}": 1, ")": 1, "]": 1, "\"": 1, "'": 1, "`": 1 };
  var BRACKET_PAIRS = { "{": "}", "(": ")", "[": "]" };

  var VOID_TAGS = {
    area:1, base:1, br:1, col:1, embed:1, hr:1, img:1, input:1,
    link:1, meta:1, param:1, source:1, track:1, wbr:1
  };

  var EMMET_TAGS = {
    html:1, head:1, body:1,
    div:1, span:1, p:1, h1:1, h2:1, h3:1, h4:1, h5:1, h6:1,
    a:1, img:1, button:1, input:1, textarea:1, select:1, option:1,
    label:1, form:1, fieldset:1, legend:1,
    ul:1, ol:1, li:1, dl:1, dt:1, dd:1,
    main:1, section:1, article:1, header:1, footer:1, nav:1, aside:1,
    details:1, summary:1, dialog:1, figure:1, figcaption:1, picture:1,
    table:1, thead:1, tbody:1, tfoot:1, tr:1, th:1, td:1,
    code:1, pre:1, blockquote:1, small:1, mark:1, strong:1, em:1,
    b:1, i:1, u:1, s:1, sub:1, sup:1,
    link:1, script:1, noscript:1, style:1, meta:1, title:1, template:1,
    br:1, hr:1, canvas:1, svg:1, iframe:1, video:1, audio:1, source:1
  };

  function isInsideRawTag(before, tag) {
    var re = new RegExp("<(\\/?)" + tag + "\\b[^>]*>", "gi");
    var inside = false, m;
    while ((m = re.exec(before)) !== null) {
      if (m[1] === "/") inside = false;
      else if (!/\/>$/.test(m[0])) inside = true;
    }
    return inside;
  }

  function isInsideHtmlComment(before) {
    var lastOpen = before.lastIndexOf("<!--");
    if (lastOpen < 0) return false;
    return before.lastIndexOf("-->") < lastOpen;
  }

  function isInsideOpenTag(before) {
    var lt = before.lastIndexOf("<");
    if (lt < 0) return false;
    var gt = before.lastIndexOf(">");
    return lt > gt;
  }

  function getBaseLang(val) {
    var webPanel = document.getElementById("bs-ws-output-panel");
    if (webPanel && webPanel.classList.contains("bs-ws-show")) {
      var onTab = document.querySelector("#bs-ws-tabs-bar .bs-ws-tab.bs-ws-on");
      var nm = onTab ? (onTab.textContent || "").trim().toLowerCase() : "";
      if (/\.css$/.test(nm)) return "css";
      if (/\.js$/.test(nm)) return "js";
      if (/\.html?$/.test(nm)) return "html";
    }
    var badge = document.getElementById("langBadge");
    var hint = badge ? (badge.textContent || "").toLowerCase() : "";
    if (/html/.test(hint)) return "html";
    if (/css/.test(hint)) return "css";
    if (/python|\bpy\b/.test(hint)) return "py";
    if (/javascript|\bjs\b/.test(hint)) return "js";
    if (/c\+\+|cpp/.test(hint)) return "cpp";
    if (/\bc\b/.test(hint)) return "c";
    if (/\bjava\b/.test(hint)) return "java";
    if (/sql/.test(hint)) return "sql";
    if (/bash|kali|shell|powershell/.test(hint)) return "shell";

    var s = String(val || "");
    if (/<!doctype\s+html|<\/?(html|head|body|main|section|div)\b/i.test(s)) return "html";
    if (/^\s*([.#][a-zA-Z_-][\w-]*|body|html|:root|@media)\s*\{/m.test(s) && !/function\s|int\s+main/.test(s)) return "css";
    if (/^\s*(def\s+\w+|import\s+\w+|from\s+\w+\s+import|print\s*\()/m.test(s)) return "py";
    return "cpp";
  }

  function getContext(ta) {
    var val = ta.value || "";
    var pos = ta.selectionStart || 0;
    var base = getBaseLang(val);
    if (base === "html") {
      var before = val.slice(0, pos);
      if (isInsideHtmlComment(before)) return "comment";
      if (isInsideRawTag(before, "style")) return "css";
      if (isInsideRawTag(before, "script")) return "js";
    }
    return base;
  }

  function detectIndentUnit(val, lang) {
    var lines = String(val || "").split("\n");
    var tabs = 0, sp2 = 0, sp4 = 0;
    var limit = Math.min(lines.length, 80);
    for (var i = 0; i < limit; i++) {
      var m = lines[i].match(/^(\t+| +)\S/);
      if (!m) continue;
      if (m[1].charAt(0) === "\t") tabs++;
      else if (m[1].length === 2) sp2++;
      else if (m[1].length === 4) sp4++;
    }
    if (tabs > sp2 && tabs > sp4) return "\t";
    if (sp2 > sp4) return "  ";
    if (sp4 > sp2) return "    ";
    return (lang === "html" || lang === "css" || lang === "js") ? "  " : "    ";
  }

  function isEscaped(str) {
    var n = 0;
    for (var i = str.length - 1; i >= 0 && str.charAt(i) === "\\"; i--) n++;
    return (n % 2) === 1;
  }

  function hasMoreOpenBraces(val) {
    var clean = String(val || "")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/\/\/[^\n]*/g, "")
      .replace(/"(?:\\.|[^"\\])*"/g, "")
      .replace(/'(?:\\.|[^'\\])*'/g, "");
    var open = 0, close = 0;
    for (var i = 0; i < clean.length; i++) {
      var ch = clean.charAt(i);
      if (ch === "{") open++;
      else if (ch === "}") close++;
    }
    return open > close;
  }

  function replaceText(ta, start, end, text, selStart, selEnd) {
    if (document.activeElement !== ta) ta.focus();
    ta.setSelectionRange(start, end);

    var inputFired = false;
    var onIn = function () { inputFired = true; };
    ta.addEventListener("input", onIn, { once: true });

    var ok = false;
    try {
      if (text === "") ok = document.execCommand("delete", false, null);
      else ok = document.execCommand("insertText", false, text);
    } catch (e) {
      ok = false;
    }
    ta.removeEventListener("input", onIn);

    if (!ok) {
      if (typeof ta.setRangeText === "function") {
        ta.setRangeText(text, start, end, "end");
      } else {
        ta.value = ta.value.slice(0, start) + text + ta.value.slice(end);
      }
    }

    ta.setSelectionRange(selStart, selEnd);
    if (!inputFired) {
      try { ta.dispatchEvent(new Event("input", { bubbles: true })); } catch (e) {}
    }

    if (text.indexOf("\n") >= 0) {
      var cs = window.getComputedStyle(ta);
      var lh = parseFloat(cs.lineHeight) || 20;
      var padTop = parseFloat(cs.paddingTop) || 10;
      var lineIdx = ta.value.slice(0, selStart).split("\n").length;
      var caretY = lineIdx * lh;
      var bottom = ta.scrollTop + ta.clientHeight - padTop - lh;
      if (caretY > bottom) {
        ta.scrollTop = Math.max(0, caretY - ta.clientHeight + padTop + lh * 2);
      }
    }
  }

  function extractOpeningHtmlTag(lineBefore) {
    var m = String(lineBefore || "").match(/<([a-zA-Z][a-zA-Z0-9-]*)(?:\s[^<>]*)?>$/);
    if (!m) return null;
    var tag = m[1];
    if (VOID_TAGS[tag.toLowerCase()]) return null;
    if (/\/>$/.test(m[0])) return null;
    return tag;
  }

  function tryEmmetExpand(ta, val, start, end, ctx, unit, lineStart, curLineBefore, fromEnter) {
    if (start !== end) return false;
    var nextCh = val.slice(start, start + 1);
    if (nextCh && /[a-zA-Z0-9_]/.test(nextCh)) return false;

    var trimmed = curLineBefore.trim();
    var isBlankDocHtml = (ctx !== "html" && ctx !== "comment" && ctx !== "css" && ctx !== "js" &&
      val.trim() === trimmed && /^(html|html:5|!)$/i.test(trimmed));

    if (ctx !== "html" && !isBlankDocHtml) return false;

    // On Enter, expand only when abbreviation is standalone on the line or right after ">"
    var abbrRe = fromEnter
      ? /(?:^[ \t]*|>[ \t]*)(!|html:5|[a-zA-Z][a-zA-Z0-9-]*(?:[.#][a-zA-Z0-9_-]+)*)$/
      : /(?:^|[\s>])(!|html:5|[a-zA-Z][a-zA-Z0-9-]*(?:[.#][a-zA-Z0-9_-]+)*)$/;

    var m = curLineBefore.match(abbrRe);
    if (!m) return false;

    var abbr = m[1];
    if (isInsideOpenTag(val.slice(0, start - abbr.length))) return false;

    var indent = (curLineBefore.match(/^[ \t]*/) || [""])[0];

    // HTML5 boilerplate on ! or html:5 (+ Enter or Tab)
    if (abbr === "!" || abbr.toLowerCase() === "html:5") {
      var boilerUnit = detectIndentUnit(val, "html");
      var boiler =
        "<!DOCTYPE html>\n" +
        "<html lang=\"en\">\n" +
        "<head>\n" +
        boilerUnit + "<meta charset=\"UTF-8\">\n" +
        boilerUnit + "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">\n" +
        boilerUnit + "<title>Document</title>\n" +
        "</head>\n" +
        "<body>\n" +
        boilerUnit + "\n" +
        "</body>\n" +
        "</html>";
      var caretOffset = boiler.indexOf("<body>\n" + boilerUnit) + ("<body>\n" + boilerUnit).length;
      var repBoil = start - abbr.length;
      replaceText(ta, repBoil, start, boiler, repBoil + caretOffset, repBoil + caretOffset);
      return true;
    }

    var tagMatch = abbr.match(/^[a-zA-Z][a-zA-Z0-9-]*/);
    if (!tagMatch) return false;
    var tag = tagMatch[0].toLowerCase();
    if (!EMMET_TAGS[tag]) return false;

    var rest = abbr.slice(tag.length);
    var id = "";
    var classes = [];
    var parts = rest.match(/[.#][a-zA-Z0-9_-]+/g) || [];
    for (var i = 0; i < parts.length; i++) {
      if (parts[i].charAt(0) === "#") id = parts[i].slice(1);
      else classes.push(parts[i].slice(1));
    }

    var attrs = "";
    if (id) attrs += " id=\"" + id + "\"";
    if (classes.length) attrs += " class=\"" + classes.join(" ") + "\"";

    var ins = "", cOff = 0;
    if (tag === "a") {
      ins = "<a" + attrs + " href=\"\"></a>";
      cOff = ins.indexOf("href=\"\"") + 6;
    } else if (tag === "img") {
      ins = "<img" + attrs + " src=\"\" alt=\"\">";
      cOff = ins.indexOf("src=\"\"") + 5;
    } else if (tag === "input") {
      ins = "<input" + attrs + " type=\"text\" placeholder=\"\">";
      cOff = ins.indexOf("placeholder=\"\"") + 13;
    } else if (tag === "source") {
      ins = "<source" + attrs + " src=\"\" type=\"\">";
      cOff = ins.indexOf("src=\"\"") + 5;
    } else if (tag === "link") {
      ins = "<link rel=\"stylesheet\" href=\"style.css\">";
      cOff = ins.length;
    } else if (tag === "meta") {
      ins = "<meta name=\"\" content=\"\">";
      cOff = ins.indexOf("name=\"\"") + 6;
    } else if (VOID_TAGS[tag]) {
      ins = "<" + tag + attrs + ">";
      cOff = ins.length;
    } else if (tag === "ul" || tag === "ol") {
      ins = "<" + tag + attrs + ">\n" + indent + unit + "<li></li>\n" + indent + "</" + tag + ">";
      cOff = ins.indexOf("<li>") + 4;
    } else if (tag === "table") {
      ins = "<table" + attrs + ">\n" + indent + unit + "<tr>\n" + indent + unit + unit + "<td></td>\n" + indent + unit + "</tr>\n" + indent + "</table>";
      cOff = ins.indexOf("<td>") + 4;
    } else {
      ins = "<" + tag + attrs + "></" + tag + ">";
      cOff = ins.indexOf(">") + 1;
    }

    var repStart = start - abbr.length;
    replaceText(ta, repStart, end, ins, repStart + cOff, repStart + cOff);
    return true;
  }

  function handleEnter(ta, val, start, end, ctx, unit, lineStart, curLineBefore, curLineAfter) {
    var indent = (curLineBefore.match(/^[ \t]*/) || [""])[0];
    var leftTrim = curLineBefore.replace(/[ \t]+$/, "");
    var rightTrim = curLineAfter.replace(/^[ \t]+/, "");
    var leadRightSpaces = curLineAfter.length - rightTrim.length;
    var prevCh = leftTrim.charAt(leftTrim.length - 1);
    var nextCh = rightTrim.charAt(0);

    // 1. Inside { | }, ( | ), [ | ] -> 1st line open, 2nd line indented cursor, 3rd line close
    if (prevCh && nextCh && BRACKET_PAIRS[prevCh] === nextCh) {
      var ins = "\n" + indent + unit + "\n" + indent;
      var caret = start + 1 + indent.length + unit.length;
      replaceText(ta, start, end + leadRightSpaces, ins, caret, caret);
      return true;
    }

    // 2. Inside HTML <tag>|</tag> (including <style>|</style> and <script>|</script>) -> 3-line block
    var isRawClosePair = (ctx === "css" || ctx === "js") && /^<\/(?:style|script)\s*>/i.test(rightTrim);
    if (ctx === "html" || isRawClosePair) {
      var openTag = extractOpeningHtmlTag(leftTrim);
      if (openTag) {
        var closeRe = new RegExp("^<\\/" + openTag + "\\s*>", "i");
        if (closeRe.test(rightTrim)) {
          var hIns = "\n" + indent + unit + "\n" + indent;
          var hCaret = start + 1 + indent.length + unit.length;
          replaceText(ta, start, end + leadRightSpaces, hIns, hCaret, hCaret);
          return true;
        }
        if (ctx === "html") {
          var hNext = "\n" + indent + unit;
          replaceText(ta, start, end, hNext, start + hNext.length, start + hNext.length);
          return true;
        }
      }
    }

    // 3. VS Code Emmet on Enter: html -> <html>|</html>, div.card -> <div class="card">|</div>
    if (tryEmmetExpand(ta, val, start, end, ctx, unit, lineStart, curLineBefore, true)) {
      return true;
    }

    // 4. After { / [ / ( / Python : -> indent next line (auto-close unbalanced { for paste/mobile)
    var opensBlock = (prevCh === "{" || prevCh === "[" || prevCh === "(") || (ctx === "py" && prevCh === ":");
    if (opensBlock && ctx !== "html" && ctx !== "comment") {
      if (prevCh === "{" && rightTrim === "" && ctx !== "py" && hasMoreOpenBraces(val)) {
        var autoClose = "\n" + indent + unit + "\n" + indent + "}";
        var aCaret = start + 1 + indent.length + unit.length;
        replaceText(ta, start, end, autoClose, aCaret, aCaret);
        return true;
      }
      var deeper = "\n" + indent + unit;
      replaceText(ta, start, end, deeper, start + deeper.length, start + deeper.length);
      return true;
    }

    // 5. Preserve current line indentation on normal Enter
    if (indent.length > 0) {
      var same = "\n" + indent;
      replaceText(ta, start, end, same, start + same.length, start + same.length);
      return true;
    }
    return false;
  }

  function handleTab(ta, val, start, end, ctx, unit, lineStart, curLineBefore, shiftKey) {
    if (shiftKey) {
      var adjEnd = (end > start && val.charAt(end - 1) === "\n") ? end - 1 : end;
      var lEnd = val.indexOf("\n", adjEnd);
      var blockEnd = lEnd < 0 ? val.length : lEnd;
      var block = val.slice(lineStart, blockEnd);
      var lines = block.split("\n");
      var firstRemoved = 0, totalRemoved = 0;
      for (var i = 0; i < lines.length; i++) {
        var rm = 0;
        if (lines[i].charAt(0) === "\t") rm = 1;
        else {
          var sm = lines[i].match(/^ +/);
          if (sm) rm = Math.min(sm[0].length, unit.length);
        }
        if (rm > 0) lines[i] = lines[i].slice(rm);
        if (i === 0) firstRemoved = rm;
        totalRemoved += rm;
      }
      if (totalRemoved === 0) return true;
      var newStart = Math.max(lineStart, start - firstRemoved);
      var newEnd = Math.max(newStart, end - totalRemoved);
      replaceText(ta, lineStart, blockEnd, lines.join("\n"), newStart, newEnd);
      return true;
    }

    if (start !== end && val.slice(start, end).indexOf("\n") >= 0) {
      var aEnd = (val.charAt(end - 1) === "\n") ? end - 1 : end;
      var bEndIdx = val.indexOf("\n", aEnd);
      var bEnd = bEndIdx < 0 ? val.length : bEndIdx;
      var mLines = val.slice(lineStart, bEnd).split("\n");
      for (var j = 0; j < mLines.length; j++) mLines[j] = unit + mLines[j];
      replaceText(ta, lineStart, bEnd, mLines.join("\n"), start + unit.length, end + unit.length * mLines.length);
      return true;
    }

    if (tryEmmetExpand(ta, val, start, end, ctx, unit, lineStart, curLineBefore, false)) return true;

    replaceText(ta, start, end, unit, start + unit.length, start + unit.length);
    return true;
  }

  function handleHtmlCloseTag(ta, val, start, end, ctx) {
    if (ctx !== "html" || start !== end) return false;
    var before = val.slice(Math.max(0, start - 260), start);
    var lt = before.lastIndexOf("<");
    if (lt < 0 || before.lastIndexOf(">") > lt) return false;

    var frag = before.slice(lt);
    if (/^<\s*[\/!?]/.test(frag)) return false;
    if (/\/\s*$/.test(frag)) return false;
    var m = frag.match(/^<([a-zA-Z][a-zA-Z0-9-]*)(?:\s[\s\S]*)?$/);
    if (!m) return false;

    var tag = m[1];
    var lower = tag.toLowerCase();
    if (VOID_TAGS[lower]) return false;

    var after = val.slice(start, start + tag.length + 4).toLowerCase();
    if (after.indexOf("</" + lower + ">") === 0) return false;

    replaceText(ta, start, end, "></" + tag + ">", start + 1, start + 1);
    return true;
  }

  function onKeyDown(ev) {
    if (!ev || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (ev.isComposing || ev.keyCode === 229 || ev.key === "Unidentified") return;

    var ta = ev.currentTarget;
    var val = ta.value || "";
    var start = ta.selectionStart;
    var end = ta.selectionEnd;
    if (typeof start !== "number" || typeof end !== "number") return;

    var ctx = getContext(ta);
    var unit = detectIndentUnit(val, ctx);
    var lineStart = val.lastIndexOf("\n", start - 1) + 1;
    var lineEndIdx = val.indexOf("\n", end);
    var lineEnd = lineEndIdx < 0 ? val.length : lineEndIdx;
    var curLineBefore = val.slice(lineStart, start);
    var curLineAfter = val.slice(end, lineEnd);
    var key = ev.key;

    if (key === "Enter") {
      if (handleEnter(ta, val, start, end, ctx, unit, lineStart, curLineBefore, curLineAfter)) {
        ev.preventDefault();
        ev.stopPropagation();
        if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
      }
      return;
    }

    if (key === "Tab") {
      if (handleTab(ta, val, start, end, ctx, unit, lineStart, curLineBefore, ev.shiftKey)) {
        ev.preventDefault();
        ev.stopPropagation();
        if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
      }
      return;
    }

    if (key === "Backspace" && start === end && start > 0 && end < val.length) {
      var pCh = val.charAt(start - 1);
      var nCh = val.charAt(end);
      if (OPEN_PAIRS[pCh] && OPEN_PAIRS[pCh] === nCh) {
        ev.preventDefault();
        ev.stopPropagation();
        if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
        replaceText(ta, start - 1, end + 1, "", start - 1, start - 1);
      }
      return;
    }

    if (key === ">") {
      if (handleHtmlCloseTag(ta, val, start, end, ctx)) {
        ev.preventDefault();
        ev.stopPropagation();
        if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
      }
      return;
    }

    if (CLOSE_CHARS[key] && start === end && val.charAt(end) === key) {
      if (key === "\"" || key === "'" || key === "`") {
        if (!isEscaped(curLineBefore)) {
          ev.preventDefault();
          ev.stopPropagation();
          if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
          ta.setSelectionRange(end + 1, end + 1);
          return;
        }
      } else {
        ev.preventDefault();
        ev.stopPropagation();
        if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
        ta.setSelectionRange(end + 1, end + 1);
        return;
      }
    }

    if (key === "}" && start === end && /^[ \t]+$/.test(curLineBefore) && curLineAfter.trim() === "") {
      var rm = 0;
      if (curLineBefore.charAt(curLineBefore.length - 1) === "\t") rm = 1;
      else rm = Math.min(curLineBefore.length, unit.length);
      if (rm > 0) {
        var newIndent = curLineBefore.slice(0, curLineBefore.length - rm);
        ev.preventDefault();
        ev.stopPropagation();
        if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
        replaceText(ta, lineStart, end, newIndent + "}", lineStart + newIndent.length + 1, lineStart + newIndent.length + 1);
        return;
      }
    }

    if (OPEN_PAIRS[key]) {
      if (key === "\"" || key === "'" || key === "`") {
        if (isEscaped(curLineBefore)) return;
        if (ctx === "html" && key === "'" && !isInsideOpenTag(val.slice(0, start))) return;
        if (ctx === "html" && key === "`") return;
        if (start === end) {
          var prevChar = start > 0 ? val.charAt(start - 1) : "";
          var nextChar = end < val.length ? val.charAt(end) : "";
          if (key === "'" && /[a-zA-Z0-9_]/.test(prevChar)) return;
          if (/[a-zA-Z0-9_]/.test(nextChar)) return;
        }
      }
      var close = OPEN_PAIRS[key];
      ev.preventDefault();
      ev.stopPropagation();
      if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
      if (start !== end) {
        var sel = val.slice(start, end);
        replaceText(ta, start, end, key + sel + close, start + 1, end + 1);
      } else {
        replaceText(ta, start, end, key + close, start + 1, start + 1);
      }
    }
  }

  function attach(attempt) {
    var ta = document.getElementById("codeInput");
    if (!ta) {
      if ((attempt || 0) < 20) setTimeout(function () { attach((attempt || 0) + 1); }, 180);
      return;
    }
    if (ta.getAttribute("data-bs-smart") === "1") return;
    ta.setAttribute("data-bs-smart", "1");
    ta.addEventListener("keydown", onKeyDown, true);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { setTimeout(function () { attach(0); }, 80); });
  } else {
    setTimeout(function () { attach(0); }, 80);
  }
  window.addEventListener("load", function () { setTimeout(function () { attach(0); }, 220); });
})();