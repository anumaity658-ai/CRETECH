// Homepage hero: on laptops / tablets each banner plays its 8-second video sped up to fit the 5-second slide (no sound) instead of the photo.
// Phones keep the portrait photos + animation, because a wide video would be cut a lot on a tall phone screen.
(function () {
  if (matchMedia("(max-width: 600px)").matches) return;
  document.querySelectorAll(".hero-slide").forEach(function (sl, i) {
    var m = sl.querySelector(".hero-media"), v = document.createElement("video");
    v.className = "hv-video"; v.src = "assets/images/hero/videos/hero-" + (i + 1) + "-c.mp4";
    v.muted = true; v.playsInline = true; v.loop = true; v.preload = i ? "metadata" : "auto"; v.setAttribute("muted", ""); v.setAttribute("playsinline", "");
    // play the whole video in 5 s (slide time in js/script.js), nothing is cut
    var fit = function () { if (v.duration) v.defaultPlaybackRate = v.playbackRate = Math.max(1, v.duration / 4.95); };
    v.addEventListener("loadedmetadata", fit); v.addEventListener("play", fit);
    m.appendChild(v);
    var go = function () { if (sl.classList.contains("is-active")) { try { v.currentTime = 0; } catch (e) {} v.play().catch(function () {}); } else v.pause(); };
    new MutationObserver(go).observe(sl, { attributes: true, attributeFilter: ["class"] }); go();
  });
})();
