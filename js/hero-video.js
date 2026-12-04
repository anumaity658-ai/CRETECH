// Homepage hero: on laptops / tablets each banner plays its 8-second video at normal speed (the slide changes after 5-6 s, see js/script.js) (no sound) instead of the photo.
// Phones keep the portrait photos + animation, because a wide video would be cut a lot on a tall phone screen.
(function () {
  if (matchMedia("(max-width: 600px)").matches) return;
  document.querySelectorAll(".hero-slide").forEach(function (sl, i) {
    var m = sl.querySelector(".hero-media"), v = document.createElement("video");
    v.className = "hv-video"; v.src = "assets/images/hero/videos/hero-" + (i + 1) + "-c.mp4";
    v.muted = true; v.playsInline = true; v.loop = true; v.preload = i ? "metadata" : "auto"; v.setAttribute("muted", ""); v.setAttribute("playsinline", "");
    m.appendChild(v);
    var go = function () { if (sl.classList.contains("is-active")) { try { v.currentTime = 0; } catch (e) {} v.play().catch(function () {}); } else v.pause(); };
    new MutationObserver(go).observe(sl, { attributes: true, attributeFilter: ["class"] }); go();
  });
})();
