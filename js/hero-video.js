// Homepage hero: each banner plays its 8-second video at normal speed (no sound) instead of the photo.
// Laptops / tablets: the video fills the banner. Phones: the same video, whole, in a box under the text (css "PHONE HERO VIDEO").
// Change of banner = a 1.5 s crossfade: 1.5 s before the current video ends the next banner starts its video from 0
// and fades in on top (css "hv-mode"); the old video keeps playing underneath at full opacity and is paused only
// once the fade is over. The next video is fetched while the current one plays.
// Speed: each video shows its own first frame (hero-N-c-poster.jpg, a small picture) at once while it loads.
(function () {
  // phones with "reduce motion" on: only the video's first frame (poster), no video download
  var still = matchMedia("(max-width: 600px)").matches && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var slider = document.querySelector(".hero-slider");
  var slides = [].slice.call(document.querySelectorAll(".hero-slide"));
  if (!slider || !slides.length) return;
  var FADE = 1.5;
  slider.classList.add("hv-mode");
  var vids = slides.map(function (sl, i) {
    var m = sl.querySelector(".hero-media"), v = document.createElement("video"), f = "assets/images/hero/videos/hero-" + (i + 1) + "-c";
    v.className = "hv-video"; v.poster = f + "-poster.jpg"; v.dataset.src = f + ".mp4";
    v.muted = true; v.playsInline = true; v.loop = true; v.preload = i === 0 && !still ? "auto" : "none"; v.setAttribute("muted", ""); v.setAttribute("playsinline", "");
    m.appendChild(v);
    return v;
  });
  var load = function (v) { if (v && !still && !v.getAttribute("src")) { v.preload = "auto"; v.src = v.dataset.src; } };
  var play = function (v) { if (!still) v.play().catch(function () {}); };
  slides.forEach(function (sl, i) {
    var v = vids[i], next = vids[(i + 1) % vids.length], wasActive = false, raf = 0, fired = false;
    // watch the playing video: 1.5 s before its end, bring in the next banner
    var watch = function () {
      raf = 0;
      if (!sl.classList.contains("is-active")) return;
      if (!fired && v.duration && v.currentTime >= v.duration - FADE) {
        fired = true;
        if (slider.heroNext) slider.heroNext();
        return;
      }
      raf = requestAnimationFrame(watch);
    };
    var go = function () {
      var active = sl.classList.contains("is-active");
      if (active && !wasActive) {
        wasActive = true; fired = false; v.loop = true;
        load(v);
        // the next banner's video downloads while this one plays
        if (v.readyState >= 4) load(next);
        else v.addEventListener("canplaythrough", function () { load(next); }, { once: true });
        try { v.currentTime = 0; } catch (e) {}
        play(v);
        // a slow phone may refuse the first play(): try again once the video can play
        v.addEventListener("canplay", function () { if (sl.classList.contains("is-active") && v.paused) play(v); }, { once: true });
        if (!raf) raf = requestAnimationFrame(watch);
      } else if (!active) {
        wasActive = false;
        // leaving: keep playing under the incoming banner until the fade is over (holding the last frame, no jump to the start)
        v.loop = false;
        if (!sl.classList.contains("is-leaving")) v.pause();
      }
    };
    new MutationObserver(go).observe(sl, { attributes: true, attributeFilter: ["class"] }); go();
  });
  // hidden browser tab: pause; back: play the current banner again
  document.addEventListener("visibilitychange", function () {
    vids.forEach(function (v, i) { if (document.hidden) v.pause(); else if (slides[i].classList.contains("is-active")) play(v); });
  });
})();
