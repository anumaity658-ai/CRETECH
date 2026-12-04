// Homepage "Our Work, Growth & Trust": shows the design image with a reveal when the section comes into view.
(function () {
  var init = function () {
    var sec = document.querySelector(".gt");
    if (!sec || sec.getAttribute("data-ready")) return;
    sec.setAttribute("data-ready", "1");
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
    sec.classList.add("gt-anim");
    var io = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { io.disconnect(); sec.classList.add("gt-in"); } }, { threshold: .2 });
    io.observe(sec);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
