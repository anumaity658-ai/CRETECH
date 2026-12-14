/*
 * Main site script: picks the page data, renders each page into its slots,
 * then wires up the mobile menu and the enquiry form.
 *
 * Data comes from window.SITE_DATA (inlined by page.php, includes admin edits)
 * or falls back to window.SITE_CONFIG (content/site-config.js) when a template
 * is opened without PHP.
 */
(function () {
  "use strict";

  var C = window.SiteComponents;
  var esc = C.esc, rich = C.rich, link = C.link, image = C.image;

  var data = window.SITE_DATA || window.SITE_CONFIG;
  var pageData = window.PAGE_DATA || {};
  var page = pageData.page || document.body.getAttribute("data-page") || "home";
  var params = new URLSearchParams(window.location.search);

  if (!data) {
    console.error("Squared Creation: no site data found.");
    return;
  }

  function findService(slug) {
    return (data.services || []).filter(function (s) { return s.slug === slug; })[0] || null;
  }

  /* ---------- Page renderers ---------- */

  var pages = {};

  pages.home = function () {
    var h = data.home;
    var heroHtml = C.heroSlider(h.heroSlides, h.heroStats);

    var about = C.homeAbout(h.aboutSection);
    var services = C.homeServices(h.servicesSection, data.services);

    var work = C.homeWork(h.workSection);
    var tech = C.homeTech(h.techSection);
    var journey = C.homeJourney(h.journeySection);
    var build = C.homeBuild(h.buildSection);
    var why = C.homeWhy(h.whySection);
    var trust = C.homeTrust(h.trustSection);
    var different = C.homeDifferent(h.differentSection);
    var process = C.homeFlow(h.processFlow, "flow-process");
    var faqSection = C.homeFaq(h.faqSection);

    return heroHtml + about + services + work + tech + journey + build + why + trust + different + process + faqSection + C.cta(data);
  };

  pages.services = function () {
    return C.servicesPage(data.servicesPage, data.services);
  };

  pages["service-detail"] = function () {
    var service = findService(pageData.slug || params.get("slug"));
    if (!service) return pages["not-found"]();
    // "Other services" slider: just before the FAQ on designed pages (at the end when there is no FAQ)
    var others = C.otherServices(service.slug, data.servicesPage, data.services);
    function withOthers(html) {
      var at = html.search(/<section class="(wd|cv)-faq"/);
      return at === -1 ? html + others : html.slice(0, at) + others + html.slice(at);
    }
    if (service.page && service.page.layout === "canvas") return withOthers(C.serviceCanvas(service, service.page)); // own design, item by item
    if (service.page && service.page.hero) return withOthers(C.serviceLanding(service, service.page)); // service with its own design
    var d = data.serviceDetail;

    // same banner as every other service page; service.hero (optional) can override any part of it
    var hero = Object.assign({
      eyebrow: service.title, title: service.title, text: service.summary || service.short,
      primary: { label: "Get Started", href: "contact-us?service=" + encodeURIComponent(service.title) }
    }, service.hero || {});
    return C.serviceHero(hero) +
      '<section class="section detail-layout"><div class="detail-copy"><p class="detail-intro">' + esc(service.intro) + "</p>" +
      "<h2>" + rich(d.includedTitle) + '</h2><ul class="check-list">' +
      (service.features || []).map(function (f) { return "<li>" + esc(f) + "</li>"; }).join("") + "</ul></div>" +
      '<img class="detail-image" src="' + esc(image(service.image, 900)) + '" alt="' + esc(service.title) + '" loading="lazy"></section>' +
      '<section class="section detail-process"><h2>' + rich(d.processTitle) + "</h2>" + C.processSteps(data.process.steps) + "</section>" +
      others + C.cta(data);
  };

  pages.about = function () {
    var a = data.about || {};
    return C.aboutPage(a);
  };
  pages.process = function () {
    return C.processPage(data.processPage);
  };

  pages.contact = function () {
    var c = data.contact || {};
    var status = "";
    if (params.has("sent")) status = C.notice(c.success);
    else if (params.has("error")) status = C.notice(c.error, true);
    return C.contactPage(data.contactPage, {
      services: (data.services || []).map(function (s) { return s.title; }),
      chosen: params.get("service") || "",
      token: pageData.formToken || "",
      status: status
    });
  };

  function legalPage(key) {
    return function () {
      var l = data.legal[key];
      return C.subHero({ title: l.title, text: l.intro }) +
        '<section class="content-page"><h2>' + esc(l.title) + "</h2>" +
        (l.body || []).map(function (p) { return "<p>" + rich(p) + "</p>"; }).join("") +
        '<p>For questions, contact <a class="inline-link" href="mailto:' + esc(data.site.email) + '">' + esc(data.site.email) + "</a>.</p></section>";
    };
  }
  pages["privacy-policy"] = legalPage("privacy-policy");
  pages["terms-and-conditions"] = legalPage("terms-and-conditions");
  pages.disclaimer = legalPage("disclaimer");

  // Blog list and articles (js/blog.js, loaded only on the blog templates)
  if (window.SiteBlog) {
    pages.blog = function () { return window.SiteBlog.list(data, pageData); };
    pages["blog-post"] = function () { return window.SiteBlog.post(data, pageData); };
  }

  pages["not-found"] = function () {
    var n = data.notFound;
    return '<section class="sub-hero not-found"><h1>' + rich(n.title) + "</h1><p>" + esc(n.text) + "</p>" +
      '<div class="hero-actions">' + C.button(n.button, "btn-orange") + C.button({ label: "View Services", href: "services" }, "btn-outline", false) + "</div></section>";
  };

  /* ---------- Fill the slots ---------- */

  function fill(slot, html) {
    var el = document.querySelector('[data-slot="' + slot + '"]');
    if (el) el.outerHTML = html;
  }

  // Service banner: white text on a dark picture, dark text on a light one. Looks at the text side
  // (left 45%) of the picture, so any new picture from the admin gets the right text colour by itself.
  // A banner with "textColor": "light" or "dark" in its data keeps that colour instead.
  function heroTextColour() {
    var hero = document.querySelector(".svh:not(.on-dark):not(.on-light)");
    var pic = hero && hero.querySelector(".svh-img");
    if (!pic) return;
    function check() {
      try {
        var w = 48, h = 14, cv = document.createElement("canvas");
        cv.width = w; cv.height = h;
        var ctx = cv.getContext("2d");
        ctx.drawImage(pic, 0, 0, pic.naturalWidth * 0.45, pic.naturalHeight, 0, 0, w, h);
        var px = ctx.getImageData(0, 0, w, h).data, sum = 0;
        for (var i = 0; i < px.length; i += 4) sum += 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2];
        if (sum / (px.length / 4) < 140) hero.classList.add("on-dark");
      } catch (e) { /* picture from another site: keep dark text */ }
    }
    if (pic.complete && pic.naturalWidth) check(); else pic.addEventListener("load", check);
  }

  var main = document.querySelector('[data-slot="page"]');
  fill("header", C.header(data, page));
  if (main) main.innerHTML = (pages[page] || pages["not-found"])();
  heroTextColour();
  if (window.SiteBlog && (page === "blog" || page === "blog-post")) window.SiteBlog.init(data, pageData);

  // "Other services" slider arrows: move by one card
  document.querySelectorAll(".osv-slider").forEach(function (s) {
    var row = s.querySelector(".osv-row");
    function step() {
      var c = row.querySelector(".osv-card");
      return c ? c.getBoundingClientRect().width + parseFloat(getComputedStyle(row).columnGap || 14) : 300;
    }
    s.querySelector(".prev").addEventListener("click", function () { row.scrollBy({ left: -step(), behavior: "smooth" }); });
    s.querySelector(".next").addEventListener("click", function () { row.scrollBy({ left: step(), behavior: "smooth" }); });
  });
  fill("footer", C.footer(data));

  /* ---------- Service canvas pages: fit each text block to its reference width ----------
     Desktop only: the widest line of every text item is scaled to the width it has in the
     reference (--k), so line breaks and lengths match the design. Phones use normal sizes. */
  var canvas = document.querySelector(".cv-page");
  if (canvas) {
    var fitText = function () {
      var wide = window.matchMedia("(min-width: 981px)").matches;
      var wrap = canvas.querySelector(".cv-wrap"), u = wrap ? wrap.getBoundingClientRect().width / 1024 : 1; // 1 reference px
      canvas.querySelectorAll(".cv-t:not(.cv-list)").forEach(function (el) {
        el.style.removeProperty("--k");
        if (!wide && !el.closest(".cv-grp")) return;
        var lined = el.classList.contains("ln");
        if (lined && !el.getAttribute("data-tw")) return;
        var range = document.createRange();
        range.selectNodeContents(lined ? el.firstElementChild : el);
        var w = range.getBoundingClientRect().width, target = lined ? parseFloat(el.getAttribute("data-tw")) * u : el.getBoundingClientRect().width;
        if (w > 0 && target > 0) el.style.setProperty("--k", Math.min(1.35, Math.max(.7, target / w)).toFixed(4));
      });
    };
    fitText();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitText);
    var fitTimer;
    window.addEventListener("resize", function () { clearTimeout(fitTimer); fitTimer = setTimeout(fitText, 150); });
  }

  /* ---------- "Technologies We Use": scale the 1672px design canvas to the section width ---------- */
  var techEco = document.querySelector(".tech-eco");
  if (techEco) {
    var fitTech = function () { techEco.style.setProperty("--k", Math.min(1, techEco.clientWidth / 1672).toFixed(4)); };
    fitTech();
    window.addEventListener("resize", fitTech);
  }

  /* ---------- Mobile menu ---------- */

  var toggle = document.querySelector(".menu-toggle");
  var nav = document.querySelector(".main-nav");
  if (toggle && nav) {
    var setOpen = function (open) {
      nav.classList.toggle("open", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    };
    toggle.addEventListener("click", function () { setOpen(!nav.classList.contains("open")); });
    nav.addEventListener("click", function (e) { if (e.target.closest("a")) setOpen(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") setOpen(false); });
  }

  /* ---------- Hero slider ----------
     Motion (styles in css/cms.css):
     - every 5 s the next slide cross-fades in (1.2 s); the old slide gets "is-leaving"
       so its photo keeps zooming and darkens while its text lifts away
     - each heading is split into words here, so the words can rise one by one
     - photos 2+ load, and the rotation starts, 1.5 s after the page has loaded (or after 8 s) */

  var slider = document.querySelector(".hero-slider");
  if (slider) {
    var SLIDE_TIMES = [6000, 5000, 5000]; // how long each slide shows (ms): 1st banner 6 s, others 5 s; videos play at normal speed
    var LEAVE_TIME = 1250;
    var slides = Array.prototype.slice.call(slider.querySelectorAll(".hero-slide"));
    var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var SVG_NS = "http://www.w3.org/2000/svg";

    // <span class="rv-word"><span style="--i:N">word</span></span>; N sets each word's delay.
    var wrapWords = function (element, counter) {
      Array.prototype.slice.call(element.childNodes).forEach(function (node) {
        if (node.nodeType === 3) {
          var fragment = document.createDocumentFragment();
          node.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { fragment.appendChild(document.createTextNode(part)); return; }
            var outer = document.createElement("span");
            var inner = document.createElement("span");
            outer.className = "rv-word";
            inner.textContent = part;
            inner.style.setProperty("--i", String(counter.value++));
            outer.appendChild(inner);
            fragment.appendChild(outer);
          });
          node.parentNode.replaceChild(fragment, node);
        } else if (node.nodeType === 1 && node.namespaceURI !== SVG_NS) {
          wrapWords(node, counter); // includes the highlighted (script) words
        }
      });
    };
    slider.querySelectorAll(".hero-title").forEach(function (title) { wrapWords(title, { value: 0 }); });

    var active = 0;
    var interval = null, firstRound = true;
    var show = function (next) {
      var previous = active;
      active = (next + slides.length) % slides.length;
      slides.forEach(function (slide, i) {
        slide.classList.toggle("is-active", i === active);
        slide.classList.remove("is-leaving");
        slide.setAttribute("aria-hidden", i === active ? "false" : "true");
      });
      if (previous !== active) {
        var leaving = slides[previous];
        leaving.classList.add("is-leaving");
        setTimeout(function () { leaving.classList.remove("is-leaving"); }, slider.classList.contains("hv-mode") ? 1550 : LEAVE_TIME);
      }
    };
    var rotate = function () {
      clearTimeout(interval);
      if (reduceMotion || slides.length < 2) return;
      // the first slide has already been on screen for the 1.5 s start delay
      var wait = (SLIDE_TIMES[active] || 5000) - (firstRound ? 1500 : 0); firstRound = false;
      // laptops: js/hero-video.js moves on 1.5 s before each video ends; this timer is only a fallback
      if (slider.classList.contains("hv-mode")) wait = 12000;
      interval = setTimeout(function () { show(active + 1); rotate(); }, wait);
    };

    var started = false;
    var start = function () {
      if (started) return;
      started = true;
      slider.querySelectorAll("[data-srcset]").forEach(function (el) { el.srcset = el.getAttribute("data-srcset"); el.removeAttribute("data-srcset"); });
      slider.querySelectorAll("img[data-src]").forEach(function (img) { img.src = img.getAttribute("data-src"); img.removeAttribute("data-src"); });
      rotate();
    };
    if (document.readyState === "complete") setTimeout(start, 1500);
    else window.addEventListener("load", function () { setTimeout(start, 1500); }, { once: true });
    setTimeout(start, 8000);

    // Let the first photo's slow zoom play from the start (the class is added after the first paint).
    requestAnimationFrame(function () { requestAnimationFrame(function () { slider.classList.add("is-ready"); }); });

    // Swipe on phones/tablets: jump to the next/previous slide, then keep rotating from there.
    var go = function (index) { start(); show(index); rotate(); };
    slider.heroNext = function () { if (!reduceMotion) go(active + 1); };
    var touchX = null;
    slider.addEventListener("touchstart", function (e) { touchX = e.touches[0].clientX; }, { passive: true });
    slider.addEventListener("touchend", function (e) {
      if (touchX !== null) {
        var dx = e.changedTouches[0].clientX - touchX;
        if (Math.abs(dx) > 50) go(active + (dx < 0 ? 1 : -1));
      }
      touchX = null;
    }, { passive: true });
  }

  /* ---------- Homepage FAQ accordion (one answer open at a time) ---------- */

  document.querySelectorAll(".fx-list").forEach(function (list) {
    function setOpen(btn, open) {
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      btn.closest(".fx-item").classList.toggle("open", open);
    }
    list.addEventListener("click", function (e) {
      var btn = e.target.closest(".fx-q");
      if (!btn) return;
      var open = btn.getAttribute("aria-expanded") !== "true";
      list.querySelectorAll('.fx-q[aria-expanded="true"]').forEach(function (b) { if (b !== btn) setOpen(b, false); });
      setOpen(btn, open);
    });
  });

  /* ---------- Enquiry form ---------- */

  var form = document.querySelector(".contact-form");
  if (form && window.fetch && window.FormData) {
    var statusBox = document.querySelector(".form-status");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var btn = form.querySelector('button[type="submit"]');
      btn.disabled = true;
      statusBox.innerHTML = "";

      fetch(form.getAttribute("action"), {
        method: "POST",
        body: new FormData(form),
        headers: { Accept: "application/json" },
        credentials: "same-origin"
      })
        .then(function (res) { return res.json(); })
        .then(function (reply) {
          statusBox.innerHTML = C.notice(reply.message || (reply.ok ? data.contact.success : data.contact.error), !reply.ok);
          if (reply.ok) form.reset();
        })
        .catch(function () {
          statusBox.innerHTML = C.notice(data.contact.error, true);
        })
        .then(function () {
          btn.disabled = false;
          statusBox.scrollIntoView({ behavior: "smooth", block: "center" });
        });
    });
  }
})();

// Phones: dots under the swipeable "Our Work" row on the homepage, showing which card is in view.
window.addEventListener("load", function () {
  var row = document.querySelector('body[data-page="home"] .wk-grid');
  if (!row || row.children.length < 2) return;
  var dots = document.createElement("div");
  dots.className = "zm-dots";
  dots.setAttribute("aria-hidden", "true");
  for (var i = 0; i < row.children.length; i++) dots.appendChild(document.createElement("i"));
  row.after(dots);
  var mark = function () {
    var c = row.scrollLeft + row.clientWidth / 2, k = 0, best = 1e9;
    [].forEach.call(row.children, function (el, i) { var d = Math.abs(el.offsetLeft + el.offsetWidth / 2 - c); if (d < best) { best = d; k = i; } });
    [].forEach.call(dots.children, function (d, i) { d.classList.toggle("on", i === k); });
  };
  row.addEventListener("scroll", mark, { passive: true });
  mark();
});
