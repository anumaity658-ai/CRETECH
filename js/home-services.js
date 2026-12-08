// Homepage "Our Services": glass cards (4 in view on laptops, 3 / 2 / 1 on smaller screens) moving one card
// at a time in an endless loop, so the row is always full. Autoplay pauses on hover / focus, off screen and in
// hidden tabs (and is off for reduced motion). Side arrows, swipe and arrow keys move one card.
(function () {
  var WAIT = 3000;
  var init = function () {
    var sec = document.querySelector(".os");
    if (!sec || sec.getAttribute("data-ready")) return;
    sec.setAttribute("data-ready", "1");
    var stage = sec.querySelector(".os-stage"), track = sec.querySelector(".os-track");
    var cards = [].slice.call(track.querySelectorAll(".os-card")), total = cards.length;
    if (!total) return;
    // copies of the cards at the end: the row never runs out
    cards.forEach(function (c) {
      var k = c.cloneNode(true);
      k.setAttribute("aria-hidden", "true"); k.setAttribute("tabindex", "-1"); k.classList.add("os-copy");
      track.appendChild(k);
    });
    var pos = 0, busy = false;
    var step = function () { return cards[0].offsetWidth + parseFloat(getComputedStyle(track).columnGap || 0); };
    var all = [].slice.call(track.children);
    // only the cards in the row show; the ones beside it fade out (no cut card edge at the sides)
    var mark = function () {
      var n = parseInt(getComputedStyle(track).getPropertyValue("--n"), 10) || 4;
      all.forEach(function (c, i) { c.classList.toggle("os-out", i < pos || i >= pos + n); });
    };
    var place = function (anim) {
      if (!anim) { track.style.transition = "none"; track.classList.add("os-jump"); }
      track.style.transform = "translateX(" + (-pos * step()) + "px)";
      mark();
      if (!anim) { track.offsetWidth; track.style.transition = ""; track.classList.remove("os-jump"); }
    };
    var move = function (d) {
      if (busy) return;
      if (d < 0 && pos === 0) { pos = total; place(false); }
      pos += d; busy = true; place(true);
    };
    track.addEventListener("transitionend", function (e) {
      if (e.target !== track) return;
      busy = false;
      if (pos >= total) { pos -= total; place(false); }
    });
    // autoplay
    var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches, hover = false, seen = true, timer = null;
    var restart = function () {
      clearTimeout(timer);
      if (reduce || hover || !seen || document.hidden) return;
      timer = setTimeout(function () { busy = false; move(1); restart(); }, WAIT);
    };
    sec.querySelector(".os-prev").addEventListener("click", function () { move(-1); restart(); });
    sec.querySelector(".os-next").addEventListener("click", function () { move(1); restart(); });
    stage.addEventListener("mouseenter", function () { hover = true; restart(); });
    stage.addEventListener("mouseleave", function () { hover = false; restart(); });
    stage.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") { e.preventDefault(); move(-1); }
      if (e.key === "ArrowRight") { e.preventDefault(); move(1); }
    });
    var x0 = null, y0 = 0;
    stage.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; clearTimeout(timer); }, { passive: true });
    stage.addEventListener("touchend", function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) move(dx < 0 ? 1 : -1);
      restart();
    }, { passive: true });
    if ("IntersectionObserver" in window) new IntersectionObserver(function (en) { seen = en[0].isIntersecting; restart(); }).observe(sec);
    document.addEventListener("visibilitychange", restart);
    var t; addEventListener("resize", function () { clearTimeout(t); t = setTimeout(function () { busy = false; place(false); }, 120); });
    place(false); sec.classList.add("os-fade"); restart();
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
