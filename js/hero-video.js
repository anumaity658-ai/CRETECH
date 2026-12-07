// Homepage hero: on laptops / tablets each banner plays its 8-second video at normal speed (the slide changes after 5-6 s, see js/script.js) (no sound) instead of the photo.
// Phones keep the portrait photos + animation, because a wide video would be cut a lot on a tall phone screen.
// Speed: each video shows its own first frame (hero-N-c-poster.jpg, a small picture) at once while it loads,
// and the videos of slides 2 and 3 are only fetched when the slide before them is playing.
(function () {
  if (matchMedia("(max-width: 600px)").matches) return;
  var slides = [].slice.call(document.querySelectorAll(".hero-slide"));
  var vids = slides.map(function (sl, i) {
    var m = sl.querySelector(".hero-media"), v = document.createElement("video"), f = "assets/images/hero/videos/hero-" + (i + 1) + "-c";
    v.className = "hv-video"; v.poster = f + "-poster.jpg"; v.dataset.src = f + ".mp4";
    v.muted = true; v.playsInline = true; v.loop = true; v.preload = "none"; v.setAttribute("muted", ""); v.setAttribute("playsinline", "");
    m.appendChild(v);
    return v;
  });
  var load = function (v) { if (v && !v.getAttribute("src")) { v.preload = "auto"; v.src = v.dataset.src; } };
  slides.forEach(function (sl, i) {
    var v = vids[i];
    var go = function () {
      if (!sl.classList.contains("is-active")) { v.pause(); return; }
      load(v);
      // the next slide's video downloads while this one plays
      if (v.readyState >= 4) load(vids[(i + 1) % vids.length]);
      else v.addEventListener("canplaythrough", function () { load(vids[(i + 1) % vids.length]); }, { once: true });
      try { v.currentTime = 0; } catch (e) {}
      v.play().catch(function () {});
    };
    new MutationObserver(go).observe(sl, { attributes: true, attributeFilter: ["class"] }); go();
  });
})();
