/* Public website only: stops casual copying (right-click menu, copy, select all, view source,
   save page, print, developer-tools shortcuts). Form fields still work normally (typing, copy, paste).
   Photos can still be dragged / long-pressed. */
(function () {
  var isField = function (el) {
    return !!(el && el.closest && el.closest("input, textarea, select, [contenteditable='true']"));
  };
  var stop = function (e) { e.preventDefault(); e.stopPropagation(); return false; };

  document.addEventListener("contextmenu", function (e) { if (!isField(e.target)) stop(e); }, true);
  document.addEventListener("copy", function (e) { if (!isField(e.target)) stop(e); }, true);
  document.addEventListener("cut", function (e) { if (!isField(e.target)) stop(e); }, true);
  document.addEventListener("selectstart", function (e) { if (!isField(e.target) && e.target.tagName !== "IMG") stop(e); }, true);

  document.addEventListener("keydown", function (e) {
    var k = (e.key || "").toLowerCase(), mod = e.ctrlKey || e.metaKey, field = isField(e.target);
    if (k === "f12") return stop(e);
    // developer tools: Ctrl+Shift+I/J/C/K (Windows), Cmd+Option+I/J/C/U (Mac)
    if (mod && (e.shiftKey || e.altKey) && ["i", "j", "c", "k", "u"].indexOf(k) > -1) return stop(e);
    if (mod && ["u", "s", "p"].indexOf(k) > -1) return stop(e);              // view source, save page, print
    if (mod && !field && ["a", "c", "x"].indexOf(k) > -1) return stop(e);    // select all, copy, cut (outside form fields)
  }, true);
})();
