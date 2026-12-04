// Homepage services "center focus": the middle card is large, the others step back smaller and soft.
// Moves on by itself every 3.8 s (not while the mouse is on it, off screen or for "reduce motion");
// arrows, click a side card, swipe on phones, arrow keys.
(function () {
  var init = function () {
    var sec = document.querySelector(".cfx");
    if (!sec) return;
    var stage = sec.querySelector(".cfx-stage"), cards = [].slice.call(stage.querySelectorAll(".cfx-card")), n = cards.length;
    if (!n) return;
    var count = sec.querySelector(".cfx-count"), reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    var cur = 0, timer = null, hover = false, seen = true;
    var pad = function (x) { return String(x).padStart(2, "0"); };
    var lay = function () {
      var w = cards[0].offsetWidth, step = innerWidth < 760 ? .62 : .72;
      cards.forEach(function (c, k) {
        var d = ((k - cur) % n + n) % n;
        if (d > n / 2) d -= n;
        var a = Math.abs(d), on = d === 0;
        c.classList.toggle("is-on", on);
        c.setAttribute("aria-hidden", on ? "false" : "true");
        c.tabIndex = on ? 0 : -1;
        c.style.zIndex = 10 - a;
        c.style.opacity = a > 2 ? 0 : 1 - a * .28;
        c.style.filter = on ? "none" : "blur(" + a * 1.5 + "px) saturate(.85)";
        c.style.pointerEvents = a > 2 ? "none" : "auto";
        c.style.transform = "translateX(calc(-50% + " + Math.round(d * step * w) + "px)) scale(" + (1 - a * .18) + ")";
      });
      count.innerHTML = pad(cur + 1) + " <small>/ " + pad(n) + "</small>";
    };
    var restart = function () {
      clearTimeout(timer);
      if (reduce || hover || !seen || document.hidden) return;
      timer = setTimeout(function () { go(1); }, 3800);
    };
    var go = function (s) { cur = (cur + s + n) % n; lay(); restart(); };
    sec.querySelector(".cfx-prev").addEventListener("click", function () { go(-1); });
    sec.querySelector(".cfx-next").addEventListener("click", function () { go(1); });
    cards.forEach(function (c, k) {
      c.addEventListener("click", function (e) { if (k !== cur) { e.preventDefault(); cur = k; lay(); restart(); } });
    });
    stage.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
    });
    stage.addEventListener("mouseenter", function () { hover = true; restart(); });
    stage.addEventListener("mouseleave", function () { hover = false; restart(); });
    var sx = null;
    stage.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; }, { passive: true });
    stage.addEventListener("touchend", function (e) {
      if (sx === null) return;
      var dx = e.changedTouches[0].clientX - sx; sx = null;
      if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
    });
    document.addEventListener("visibilitychange", restart);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) { seen = en[0].isIntersecting; restart(); }).observe(sec);
    }
    var rw = innerWidth;
    addEventListener("resize", function () { if (innerWidth !== rw) { rw = innerWidth; lay(); } });
    lay(); restart();
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
