// Homepage effects (laptop + phone; nothing moves for "reduce motion"):
// - What We Can Do: cards come in sharp from a soft 3D tilt; on hover a card tilts to the mouse and a warm light follows it.
// - Our Work: the whole website scrolls slowly inside the browser frame while the card is hovered (on phones when it comes into view).
(function () {
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches, touch = matchMedia("(hover: none)").matches;
  var onView = function (els, cb, th) {
    if (!("IntersectionObserver" in window)) { els.forEach(cb); return; }
    var io = new IntersectionObserver(function (en) { en.forEach(function (e) { if (e.isIntersecting) { cb(e.target); io.unobserve(e.target); } }); }, { threshold: th || .15 });
    els.forEach(function (e) { io.observe(e); });
  };
  var start = function () {
    var cards = [].slice.call(document.querySelectorAll(".home-services .svc-card"));
    if (cards.length && !reduce) {
      document.documentElement.classList.add("sx-on");
      cards.forEach(function (c, i) {
        c.style.setProperty("--d", (i % 4) * 90 + Math.floor(i / 4) * 120 + "ms");
        var sh = document.createElement("span"); sh.className = "sx-light"; sh.setAttribute("aria-hidden", "true"); c.appendChild(sh);
        if (!touch) {
          c.addEventListener("pointermove", function (e) {
            var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
            c.style.setProperty("--rx", ((.5 - y) * 10).toFixed(2) + "deg"); c.style.setProperty("--ry", ((x - .5) * 12).toFixed(2) + "deg");
            c.style.setProperty("--mx", (x * 100).toFixed(1) + "%"); c.style.setProperty("--my", (y * 100).toFixed(1) + "%");
          });
          c.addEventListener("pointerleave", function () { c.style.setProperty("--rx", "0deg"); c.style.setProperty("--ry", "0deg"); });
        }
      });
      onView(cards, function (c) { c.classList.add("sx-in"); });
    }
    [].forEach.call(document.querySelectorAll(".wk-view"), function (view) {
      var card = view.closest(".wk-card"), page = view.querySelector(".wk-page");
      if (!card || !page) return;
      // the whole-page picture is big: fetch it only when the card is getting near the screen
      if (page.dataset.full && !page.getAttribute("src")) {
        var put = function () { if (!page.getAttribute("src")) page.src = page.dataset.full; };
        if ("IntersectionObserver" in window) { var lio = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { lio.disconnect(); put(); } }, { rootMargin: "900px 0px" }); lio.observe(card); }
        else put();
      }
      // no whole-page picture on the server: show the normal screenshot, no scrolling
      page.addEventListener("error", function () { if (page.dataset.still && page.src.indexOf(page.dataset.still) < 0) { page.src = page.dataset.still; view.classList.add("wk-still"); } });
      if (reduce) return;
      var dist = function () { return view.classList.contains("wk-still") ? 0 : Math.max(0, page.offsetHeight - view.clientHeight); };
      var to = function (y, ms) { page.style.transition = "transform " + ms + "ms cubic-bezier(.45,.05,.35,1)"; page.style.transform = "translateY(" + (-y) + "px)"; };
      var time = function () { return 8000; }; // whole page in 8 seconds: calm and readable
      // going down takes 8 s; going back up takes 3 s. A click on the picture switches direction.
      var atBottom = false, loopTimer = null;
      var down = function () { atBottom = true; view.classList.add("wk-down"); to(dist(), time()); };
      var up = function () { atBottom = false; view.classList.remove("wk-down"); to(0, 3000); };
      view.style.cursor = "pointer";
      view.addEventListener("click", function () { clearTimeout(loopTimer); if (atBottom) up(); else down(); });
      if (touch) onView([card], function () { var loop = function () { down(); loopTimer = setTimeout(function () { up(); loopTimer = setTimeout(loop, 3800); }, time() + 1400); }; loop(); }, .5);
      else { card.addEventListener("pointerenter", down); card.addEventListener("pointerleave", up); }
    });
  };
  // Journey: the road pins become one step line under the text (01 Learn ... 05 Achieve).
  // Hover / tap a step or a card: that card lights up, the others go soft.
  var journey = function () {
    var st = document.querySelector(".jr-stage"); if (!st || st.querySelector(".jr-steps")) return;
    var pins = [].slice.call(st.querySelectorAll(".jr-pin")), cards = [].slice.call(st.querySelectorAll(".jr-card"));
    if (!pins.length) return;
    var bar = document.createElement("ol"); bar.className = "jr-steps";
    bar.innerHTML = pins.map(function (p, i) { var l = p.querySelector(".jr-pin-label"), n = l ? l.textContent.replace(/^\s*\d+\s*/, "").trim() : "";
      return '<li class="jr-step"><span>' + String(i + 1).padStart(2, "0") + "</span><b>" + n + "</b></li>"; }).join("");
    (st.querySelector(".jr-intro") || st).appendChild(bar); st.classList.add("jr-steps-on");
    var steps = [].slice.call(bar.children);
    var light = function (i) { cards.forEach(function (c, k) { c.classList.toggle("jr-lit", k === i); c.classList.toggle("jr-soft", i > -1 && k !== i); });
      steps.forEach(function (s, k) { s.classList.toggle("on", k === i); }); };
    steps.forEach(function (s, i) { s.addEventListener("mouseenter", function () { light(i); }); s.addEventListener("click", function () { light(i); }); });
    cards.forEach(function (c, i) { c.addEventListener("mouseenter", function () { light(i); }); });
    st.addEventListener("mouseleave", function () { light(-1); });
  };
  // What We Build: the 3D objects float softly (CSS); hover / tap a card and its object pops up.
  // Every few seconds a soft light runs along the orange line from 01 to the flag.
  var build = function () {
    var st = document.querySelector(".build .wb-stage"); if (!st) return;
    var cards = [].slice.call(st.querySelectorAll(".wb-card"));
    cards.forEach(function (c, i) { c.style.setProperty("--i", i);
      c.addEventListener("click", function () { cards.forEach(function (o) { if (o !== c) o.classList.remove("wb-pop"); }); c.classList.toggle("wb-pop"); }); });
    var svg = st.querySelector(".wb-path"), main = svg && svg.querySelectorAll("path[d]")[1];
    if (reduce || !main || !main.animate) return;
    var L = main.getTotalLength(), run = main.cloneNode(); run.setAttribute("class", "wb-run"); run.removeAttribute("stroke");
    run.style.strokeDasharray = "110 " + (L + 110); main.parentNode.insertBefore(run, main.nextSibling);
    var anim = run.animate([{ strokeDashoffset: 110 }, { strokeDashoffset: -L, offset: .5 }, { strokeDashoffset: -L }], { duration: 7000, iterations: Infinity, delay: 1500 });
    if ("IntersectionObserver" in window) { anim.pause(); new IntersectionObserver(function (e) { if (e[0].isIntersecting) anim.play(); else anim.pause(); }).observe(st); }
  };
  // Why Choose Us (laptop): when the section comes into view the lines draw out from the centre picture
  // to each box one by one, then the box appears.
  var why = function () {
    var st = document.querySelector(".wy-stage"), svg = st && st.querySelector(".wy-lines");
    if (!svg || reduce || matchMedia("(max-width: 980px)").matches || !("IntersectionObserver" in window)) return;
    var all = [].slice.call(svg.querySelectorAll("path"));
    var mains = all.filter(function (p) { return !p.getAttribute("opacity"); }), glows = all.filter(function (p) { return p.getAttribute("opacity"); });
    [].forEach.call(st.querySelectorAll(".wy-box"), function (b, i) { b.style.setProperty("--i", i); });
    all.forEach(function (p) { var L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = L; });
    st.classList.add("wy-fx");
    var io = new IntersectionObserver(function (e) { if (!e[0].isIntersecting) return; io.disconnect(); st.classList.add("wy-go");
      mains.forEach(function (p, i) { [p, glows[i]].forEach(function (q) { if (q) { q.style.transition = "stroke-dashoffset 1s ease " + (i * .35) + "s"; q.style.strokeDashoffset = 0; } }); });
    }, { threshold: .3 });
    io.observe(st);
  };
  // Home About: the thin rail on the left starts where the first paragraph starts.
  var aboutRail = function () {
    var copy = document.querySelector(".home-about .hab-copy"), intro = copy && copy.querySelector(".hab-intro"); if (!intro) return;
    var set = function () { copy.style.setProperty("--rt", intro.offsetTop + 4 + "px"); };
    set(); addEventListener("load", set); addEventListener("resize", set);
  };
  var startAll = function () { start(); journey(); build(); why(); aboutRail(); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", startAll); else startAll();
})();
