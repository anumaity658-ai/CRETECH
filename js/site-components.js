/*
 * Shared HTML building blocks: header, footer, page heroes, cards, buttons, FAQ, steps, CTA.
 * Every piece of text goes through esc() or rich(), so content can never inject HTML.
 */
(function () {
  "use strict";

  var ENTITIES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) { return ENTITIES[c]; });
  }

  /* Text markup from content: *word* -> orange italic, \n -> line break */
  function rich(value) {
    return esc(value).replace(/\*(.+?)\*/g, "<em>$1</em>").replace(/\n/g, "<br>");
  }

  /* Links are relative to <base href> so they work on a domain and in a subfolder. */
  function link(href) {
    var h = String(href == null ? "" : href).trim();
    if (/^(https?:|mailto:|tel:)/i.test(h)) return esc(h);
    if (/^[a-z][a-z0-9+.-]*:/i.test(h)) return "#"; // javascript:, data: ...
    h = h.replace(/^\/+/, "");
    return h === "" ? "./" : esc(h);
  }

  function isExternal(href) {
    return /^https?:/i.test(String(href || ""));
  }

  function image(idOrUrl, width) {
    var v = String(idOrUrl || "");
    if (/^https?:/i.test(v) || v.indexOf("/") !== -1) return v; // full URL or a local file path

    return "https://images.unsplash.com/" + v + "?auto=format&fit=crop&w=" + (width || 700) + "&q=80";
  }

  function button(btn, cls, arrow) {
    if (!btn || !btn.label) return "";
    var ext = isExternal(btn.href) ? ' target="_blank" rel="noopener"' : "";
    return '<a class="btn ' + (cls || "btn-orange") + '" href="' + link(btn.href) + '"' + ext + ">" +
      esc(btn.label) + (arrow === false ? "" : " <span aria-hidden=\"true\">→</span>") + "</a>";
  }

  /* Small inline icons (crisp at any size, coloured by CSS) */
  var ICONS = {
    arrowUpRight: '<svg class="icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 11.5 11.5 4.5M5.5 4.5h6v6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    chevronDown: '<svg class="icon" viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };

  function brand(site, light, extraClass) {
    var src = light ? (site.logoLight || site.logo) : site.logo;
    return '<a class="brand ' + (extraClass || "") + '" href="./" aria-label="' + esc(site.name) + ' home">' +
      '<img src="' + esc(src) + '" alt="' + esc(site.name + " " + (site.tagline || "")) + '" width="1020" height="262"></a>';
  }

  function header(data, page) {
    var activePage = page === "service-detail" ? "services" : page;
    var nav = (data.nav || []).map(function (item) {
      var active = item.page === activePage;
      var attrs = active ? ' class="active" aria-current="page"' : "";
      if (item.dropdown === "services" && (data.services || []).length) {
        var items = data.services.filter(function (s) { return !s.hideFromMenu; }).map(function (s) { // "hideFromMenu": true keeps a service out of the dropdown
          return '<a href="' + esc(svcPath(s.slug)) + '">' + esc(s.title) + "</a>";
        }).join("");
        return '<div class="nav-item has-dropdown"><a href="' + link(item.href) + '"' + attrs + ">" + esc(item.label) + " " + ICONS.chevronDown + "</a>" +
          '<div class="nav-dropdown">' + items + "</div></div>";
      }
      return '<a href="' + link(item.href) + '"' + attrs + ">" + esc(item.label) + "</a>";
    }).join("");
    var cta = data.headerCta || {};
    return '<header class="site-header">' + brand(data.site) + '<span class="header-divider" aria-hidden="true"></span>' +
      '<nav class="main-nav" id="main-nav" aria-label="Main">' + nav + "</nav>" +
      '<a class="talk-btn" href="' + link(cta.href) + '">' + esc(cta.label) + " " + ICONS.arrowUpRight + "</a>" +
      '<button class="menu-toggle" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="main-nav"><span></span><span></span><span></span></button>' +
      "</header>";
  }

  /*
   * Homepage hero. Every slide is one item in home.heroSlides; the header is
   * rendered separately, so adding slides never touches the logo or navigation.
   */
  var SCRIPT_SPARK = '<svg class="script-spark" viewBox="0 0 60 60" aria-hidden="true"><path d="M30 8 42 26M8 30l24 6M14 52l20-6" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg>';
  var SCRIPT_SWASH = '<svg class="script-swash" viewBox="0 0 400 40" preserveAspectRatio="none" aria-hidden="true"><path d="M4 32C120 18 260 10 396 6" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/></svg>';

  var POSITION = /^((left|right|center|top|bottom|[0-9.]+%) ?){1,2}$/;
  function heroImgStyle(slide) {
    var parts = [];
    if (POSITION.test(slide.focus || "")) parts.push("--focus: " + slide.focus);
    if (POSITION.test(slide.zoomFrom || "")) parts.push("--zoom-from: " + slide.zoomFrom);
    return parts.length ? ' style="' + esc(parts.join("; ")) + '"' : "";
  }

  function heroSlide(slide, index, total, sharedStats) {
    var first = index === 0;
    var heading = first ? "h1" : "h2"; // one h1 per page
    var lines = (slide.titleLines || []).map(function (l) { return '<span class="hero-line">' + esc(l) + "</span>"; }).join("");
    // The script word is the highlighted part of the heading (accent colour + gold sweep).
    var script = slide.script ? '<span class="hero-script">' + SCRIPT_SPARK + "<span>" + esc(slide.script) + "</span>" + SCRIPT_SWASH + "</span>" : "";
    var stats = (slide.stats || sharedStats || []).map(function (s) {
      return "<li><strong>" + esc(s.value) + "</strong><span>" + esc(s.label) + "</span></li>";
    }).join("");
    var buttons = (slide.primary ? '<a class="hero-btn hero-btn-primary" href="' + link(slide.primary.href) + '">' + esc(slide.primary.label) + " " + ICONS.arrowUpRight + "</a>" : "") +
      (slide.secondary ? '<a class="hero-btn hero-btn-outline" href="' + link(slide.secondary.href) + '">' + esc(slide.secondary.label) + "</a>" : "");
    // Only the first photo loads straight away; the others wait in data-src / data-srcset
    // and are loaded by js/script.js shortly after the page has finished loading.
    var src = first ? ' src="' : ' data-src="';
    var srcset = first ? ' srcset="' : ' data-srcset="';
    var img = '<picture class="hero-media">' +
      // 601px and up the slide's video covers this photo (js/hero-video.js, css "hv-video"): use the video's
      // small first-frame picture there, so the big hidden photo is not downloaded for nothing
      '<source media="(min-width: 601px)"' + srcset + "assets/images/hero/videos/hero-" + (index + 1) + '-c-poster.jpg">' +
      // imagePhone = tall portrait photo (1080x2100) used on phones up to 600px wide
      (slide.imagePhone ? '<source media="(max-width: 600px)"' + srcset + esc(slide.imagePhone) + '">' : "") +
      (slide.imageSmall ? '<source media="(max-width: 760px)"' + srcset + esc(slide.imageSmall) + '">' : "") +
      "<img" + src + esc(slide.image) + '" alt="' + esc(slide.imageAlt) + '" width="2400" height="1080"' +
      // focus = which part of the photo stays in view on phones, e.g. "84% center"
      // zoomFrom = the point the slow zoom grows from, e.g. "right center" keeps the right edge uncut
      heroImgStyle(slide) +
      (first ? ' fetchpriority="high"' : ' decoding="async"') + "></picture>";

    return '<article class="hero-slide' + (first ? " is-active" : "") + (slide.textTone === "light" ? " text-light" : "") + '" aria-roledescription="slide" aria-label="' + (index + 1) + " of " + total + '"' +
      ' aria-hidden="' + (first ? "false" : "true") + '">' + img +
      '<div class="hero-content">' +
      (slide.label ? '<p class="hero-label">' + esc(slide.label) + "</p>" : "") +
      "<" + heading + ' class="hero-title">' + lines + script + "</" + heading + ">" +
      (slide.intro ? '<p class="hero-intro">' + esc(slide.intro) + "</p>" : "") +
      (buttons ? '<div class="hero-buttons">' + buttons + "</div>" : "") +
      (stats ? '<ul class="hero-stats">' + stats + "</ul>" : "") +
      "</div></article>";
  }

  /* stats = shown on every slide unless a slide has its own "stats" */
  function heroSlider(slides, stats) {
    slides = slides || [];
    if (!slides.length) return "";
    return '<section class="hero-slider" aria-roledescription="carousel" aria-label="Highlights">' +
      slides.map(function (s, i) { return heroSlide(s, i, slides.length, stats); }).join("") + "</section>";
  }

  /* Footer: cream/peach band, 4 columns with thin dividers, orange chevrons, outlined social squares.
     Text and links come from site.footerTagline / site.footerText / footerLinks / site.socials. */
  var SOCIAL_ICONS = {
    linkedin: '<path d="M6.5 10v8.5M6.5 6.3v.01M11 18.5v-5.3a2.8 2.8 0 0 1 5.6 0v5.3M11 10v8.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
    facebook: '<path d="M13.6 21v-7.6h2.6l.4-3h-3V8.5c0-.9.3-1.5 1.5-1.5h1.6V4.3c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H8v3h2.5V21z" fill="currentColor"/>',
    instagram: '<rect x="3.6" y="3.6" width="16.8" height="16.8" rx="5" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="12" cy="12" r="3.9" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="17.2" cy="6.8" r="1.2" fill="currentColor"/>',
    x: '<path d="M4.2 4h4.6l11 16h-4.6z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M19.6 4l-6.3 7.2M10.7 12.8 4.4 20" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>'
  };
  var CHEVRON = '<svg class="ft-chev" viewBox="0 0 16 16" aria-hidden="true"><path d="m6 3.5 4.5 4.5L6 12.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function footer(data) {
    var site = data.site || {};
    var links = data.footerLinks || {};
    var list = function (items) {
      return "<ul>" + (items || []).map(function (l) { return '<li><a href="' + link(l.href) + '">' + CHEVRON + "<span>" + esc(l.label) + "</span></a></li>"; }).join("") + "</ul>";
    };
    var services = links.services || (data.services || []).map(function (s) { return { label: s.title, href: svcPath(s.slug) }; });
    // a social with no real address is shown as an icon only (no made-up link)
    var socials = (site.socials || []).map(function (s) {
      var key = String(s.icon || s.label || "").toLowerCase().replace(/[^a-z]/g, "");
      var svg = '<svg viewBox="0 0 24 24" aria-hidden="true">' + (SOCIAL_ICONS[key] || "") + "</svg>";
      var real = s.url && s.url !== "#";
      return real ? '<a class="ft-social" href="' + link(s.url) + '" aria-label="' + esc(s.label) + '"' + (isExternal(s.url) ? ' target="_blank" rel="noopener"' : "") + ">" + svg + "</a>"
        : '<span class="ft-social" role="img" aria-label="' + esc(s.label) + '">' + svg + "</span>";
    }).join("");
    var legal = (links.legal || []).map(function (l) { return '<a href="' + link(l.href) + '">' + esc(l.label) + "</a>"; }).join('<span class="ft-sep" aria-hidden="true"></span>');
    return '<footer class="site-footer"><div class="ft-in">' +
      '<div class="ft-cols">' +
      '<div class="ft-col ft-brand"><a class="ft-logo" href="./" aria-label="' + esc(site.name) + ' home"><img src="' + esc(site.logo) + '" alt="' + esc(site.name) + '" width="1020" height="262" loading="lazy"></a>' +
      (site.footerTagline ? '<p class="ft-tag">' + esc(site.footerTagline) + "</p>" : "") +
      "<p class=\"ft-text\">" + esc(site.footerText) + '</p><span class="ft-dash" aria-hidden="true"></span></div>' +
      '<div class="ft-col ft-quick"><h3>Quick Links</h3>' + list(links.quick) + "</div>" +
      '<div class="ft-col ft-services"><h3>Our Services</h3>' + list(services) + "</div>" +
      '<div class="ft-col ft-follow"><h3>Follow Us</h3><div class="ft-socials">' + socials + "</div></div>" +
      "</div>" +
      '<div class="ft-bottom"><p class="ft-copy">Copyright © ' + new Date().getFullYear() + " " + esc(site.name) + ". All Rights Reserved.</p>" +
      '<nav class="ft-legal" aria-label="Legal">' + legal + "</nav></div>" +
      "</div></footer>";
  }

  function subHero(hero) {
    hero = hero || {};
    return '<section class="sub-hero"><h1>' + rich(hero.title) + "</h1>" + (hero.text ? "<p>" + rich(hero.text) + "</p>" : "") + "</section>";
  }

  function sectionHeading(title, text, btn) {
    return '<div class="section-heading"><div><h2>' + rich(title) + "</h2>" + (text ? "<p>" + rich(text) + "</p>" : "") + "</div>" +
      (btn ? button(btn, "btn-outline small") : "") + "</div>";
  }

  function serviceCard(service, useSummary) {
    return '<a class="service-card" href="' + esc(svcPath(service.slug)) + '">' +
      '<div class="service-photo" style="background-image:url(\'' + esc(image(service.image, 700)) + '\')"></div>' +
      '<div class="service-info"><span class="service-icon" aria-hidden="true">' + esc(service.icon) + "</span>" +
      "<div><h3>" + esc(service.title) + "</h3><p>" + esc(useSummary ? service.summary : service.short) + "</p></div>" +
      '<span class="circle-arrow" aria-hidden="true">↗</span></div></a>';
  }

  /* ---------- Homepage About block (right under the hero) ----------
     Left: the illustration (home.aboutSection.image, replaceable in the admin, shown whole).
     Right: label, heading, paragraphs, highlight strip, tagline. Below: three benefits in one glass panel + button. */
  function homeAbout(section) {
    if (!section || !section.title) return "";
    var paras = (section.paragraphs || []).map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("");
    var benefits = (section.benefits || []).map(function (b, i) {
      return '<div class="hab-benefit"><h3><span>' + ("0" + (i + 1)).slice(-2) + ".</span> " + esc(b.title) + "</h3><p>" + esc(b.text) + "</p></div>";
    }).join("");
    var btn = section.button && section.button.label
      ? '<a class="hab-btn" href="' + link(section.button.href) + '">' + esc(section.button.label) +
        ' <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></a>' : "";
    var visual = section.image ? '<div class="hab-visual"><img src="' + esc(section.image) + '" alt="' + esc(section.imageAlt || "") + '" loading="lazy" decoding="async"></div>' : "";
    return '<section class="home-about">' +
      '<svg class="hab-waves" viewBox="0 0 1600 260" preserveAspectRatio="none" aria-hidden="true"><defs>' +
        '<linearGradient id="habW1" x1="0" x2="1"><stop offset="0" stop-color="#f9c9a6"/><stop offset=".5" stop-color="#fde4d2"/><stop offset="1" stop-color="#f7b98f"/></linearGradient>' +
        '<linearGradient id="habW2" x1="0" x2="1"><stop offset="0" stop-color="#f47a2c"/><stop offset=".45" stop-color="#f9a56a" stop-opacity=".7"/><stop offset="1" stop-color="#f36a12"/></linearGradient>' +
        '<linearGradient id="habW3" x1="0" x2="1"><stop offset="0" stop-color="#fff7f1" stop-opacity=".9"/><stop offset="1" stop-color="#fde9dc" stop-opacity=".95"/></linearGradient></defs>' +
        '<path d="M0 150C220 90 420 200 700 160S1180 60 1600 120V260H0Z" fill="url(#habW1)" opacity=".75"/>' +
        '<path d="M0 205C260 150 520 235 820 200S1300 130 1600 175V260H0Z" fill="url(#habW2)" opacity=".85"/>' +
        '<path d="M0 232C300 200 600 255 900 228S1350 196 1600 215V260H0Z" fill="url(#habW3)"/>' +
        '<path d="M0 150C220 90 420 200 700 160S1180 60 1600 120" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="2"/></svg>' +
      '<div class="hab-in">' +
        '<div class="hab-top">' + visual +
          '<div class="hab-copy">' +
            (section.label ? '<p class="hab-label">' + esc(section.label) + "</p>" : "") +
            "<h2>" + rich(section.title) + "</h2>" +
            (section.intro ? '<p class="hab-intro">' + esc(section.intro) + "</p>" : "") +
            (section.highlight ? '<p class="hab-highlight">' + esc(section.highlight) + "</p>" : "") +
            '<div class="hab-paras">' + paras + "</div>" +
            (section.tagline ? '<p class="hab-tagline">' + esc(section.tagline) + "</p>" : "") +
          "</div>" +
        "</div>" +
        (benefits ? '<div class="hab-bottom">' +
          (section.benefitsTitle ? '<h3 class="hab-btitle"><span aria-hidden="true"></span><b>' + rich(section.benefitsTitle) + '</b><span aria-hidden="true"></span></h3>' : "") +
          '<div class="hab-row"><div class="hab-panel">' + benefits + "</div>" + btn + "</div></div>" : "") +
      "</div></section>";
  }

  /* ---------- Homepage "What We Can Do for You" section ---------- */

  // Orange outline icons for the homepage service cards (24x24 grid, coloured by CSS)
  var SERVICE_ICONS = {
    code: '<path d="M8 7 3 12l5 5M16 7l5 5-5 5M14 4l-4 16"/>',
    phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.2"/><path d="M11 18.5h2"/>',
    layers: '<path d="m12 3 9 4.8-9 4.8-9-4.8L12 3Z"/><path d="m3 12.2 9 4.8 9-4.8"/><path d="m3 16.4 9 4.8 9-4.8"/>',
    search: '<circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6"/>',
    megaphone: '<path d="M3 10v4a1 1 0 0 0 1 1h3l9 5V4L7 9H4a1 1 0 0 0-1 1Z"/><path d="m7 15 1.5 5h2.5L10 15.5M19 9.5a3 3 0 0 1 0 5"/>',
    share: '<circle cx="12" cy="5" r="2.3"/><circle cx="5" cy="18" r="2.3"/><circle cx="19" cy="18" r="2.3"/><path d="m10.9 7.1-4.8 8.8M13.1 7.1l4.8 8.8M7.3 18h9.4"/>',
    document: '<path d="M6 2.5h8l4.5 4.5v14.5H6z"/><path d="M14 2.5V7h4.5M9 11h6.5M9 14.5h6.5M9 18h4.5"/>',
    image: '<rect x="2.5" y="4" width="19" height="16" rx="2"/><circle cx="16" cy="9" r="1.7"/><path d="m2.5 17 6-6 5 5 2.5-2.5 5 5"/>',
    wrench: '<path d="M14.7 6.3a4.5 4.5 0 0 0 5.6 5.6L21 12.6a6.4 6.4 0 0 1-7.9 1.9L6.6 21a2.1 2.1 0 0 1-3-3l6.5-6.5A6.4 6.4 0 0 1 12 3.6l.7.7a4.5 4.5 0 0 0 2 2Z"/>',
    server: '<rect x="3" y="3.5" width="18" height="7" rx="1.6"/><rect x="3" y="13.5" width="18" height="7" rx="1.6"/><path d="M7 7h.01M7 17h.01M11 7h6M11 17h6"/>',
    gauge: '<path d="M3.5 17a8.5 8.5 0 1 1 17 0"/><path d="m12 17 4.5-5.5"/><circle cx="12" cy="17" r="1.4"/><path d="M6.5 12.5l1.2.8M12 8.5V10M17.5 12.5l-1.2.8"/>',
    shield: '<path d="M12 2.8 4.5 5.6v5.6c0 5 3.2 8.6 7.5 10 4.3-1.4 7.5-5 7.5-10V5.6L12 2.8Z"/><path d="m8.6 12 2.4 2.4 4.6-4.8"/>',
    landing: '<rect x="2.5" y="3.5" width="19" height="17" rx="2"/><path d="M2.5 8h19M6 11.5h7M6 14.5h5"/><rect x="6" y="16.5" width="5" height="2" rx="1"/><rect x="14.5" y="11" width="4" height="5" rx=".8"/>',
    flow: '<rect x="2.5" y="3" width="6.5" height="5" rx="1.2"/><rect x="15" y="3" width="6.5" height="5" rx="1.2"/><rect x="8.75" y="16" width="6.5" height="5" rx="1.2"/><path d="M9 5.5h6M5.75 8v3.5H12v4.5M18.25 8v3.5H12"/>'
  };
  var CARD_ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h11M12.5 7l5 5-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function homeServiceCard(card, service) {
    var icon = SERVICE_ICONS[card.icon] || SERVICE_ICONS.code;
    var photo = image(card.image || service.image, 704);
    return '<a class="svc-card" href="' + esc(svcPath(service.slug)) + '">' +
      '<div class="svc-media"><img src="' + esc(photo) + '" alt="' + esc(service.title) + '" width="704" height="320" loading="lazy" decoding="async"></div>' +
      // the same photo, blurred, shows through the frosted text panel (css: .svc-body::before)
      // (full URL, because a relative path inside a CSS variable is read from the css/ folder)
      '<div class="svc-body" style="--card-photo: url(&quot;' + esc(new URL(photo, document.baseURI).href) + '&quot;)">' +
      '<svg class="svc-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + icon + "</svg>" +
      '<div class="svc-text"><h3>' + rich(card.title || service.title) + "</h3><p>" + esc(card.text || service.short).replace(/-/g, "&#8209;") /* keep "high-performance" on one line */ + "</p></div>" +
      '<span class="svc-arrow">' + CARD_ARROW + "</span>" +
      "</div></a>";
  }

  /* ---------- Homepage "Our Services" (the approved design): the design's own room as the background,
     glass cards four in view on laptops (3 / 2 / 1 on smaller screens), moving one card at a time in an endless loop, side arrows.
     Laptop: a 1752 x 897 canvas, the heading is part of the picture (real text kept for search engines).
     Smaller screens: the same room without the heading, real heading on top. Movement: js/home-services.js ---------- */
  var OS_ARROW_L = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 6-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var OS_ARROW_R = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9.5 6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function homeServices(section, services) {
    var bySlug = {};
    (services || []).forEach(function (s) { bySlug[s.slug] = s; });
    var list = (section.cards || []).filter(function (c) { return bySlug[c.slug]; });
    var cards = list.map(function (c, i) {
      var s = bySlug[c.slug], title = String(c.title || s.title), plain = title.replace(/\n/g, " ");
      var photo = s.cardImage || s.heroImage || image(c.image || s.image, 800);
      var long = title.length > 30 || title.split("\n").some(function (l) { return l.length > 16; }); // long titles: smaller type, so they stay on 2 lines where they can
      return '<a class="os-card' + (long ? " os-long" : "") + '" href="' + esc(svcPath(c.slug)) + '" style="--i:' + i + '">' +
        '<span class="os-img"><img src="' + esc(photo) + '" alt="' + esc(plain) + '" width="750" height="600" loading="lazy" decoding="async"></span>' +
        '<span class="os-body"><span class="os-ttl"><span class="os-icw"><svg class="os-ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
        (SERVICE_ICONS[c.icon] || SERVICE_ICONS.code) + '</svg></span><i aria-hidden="true"></i><h3>' + esc(title).replace(/\n/g, "<br>") + "</h3></span>" +
        "<p>" + esc(c.text || s.short) + '</p><span class="os-go" aria-hidden="true">' + CARD_ARROW + "</span></span></a>";
    }).join("");
    return '<section class="os" aria-roledescription="carousel" aria-label="Our services"><div class="os-canvas">' +
      '<div class="os-head"><span class="os-eye"><i></i>' + esc(section.eyebrow || "What We Offer") + "<i></i></span><h2>" + rich(section.title) + "</h2>" +
      (section.text ? "<p>" + esc(section.text) + "</p>" : "") + "</div>" +
      '<div class="os-stage" tabindex="0"><div class="os-view"><div class="os-track">' + cards + "</div></div>" +
      '<button type="button" class="os-arw os-prev" aria-label="Previous services">' + OS_ARROW_L + "</button>" +
      '<button type="button" class="os-arw os-next" aria-label="Next services">' + OS_ARROW_R + "</button></div>" +
      "</div></section>";
  }

  /* ---------- Homepage "For Every Step of Your Journey" section ----------
     Desktop: a 1672 x 941 canvas (the background photo); cards and milestone pins are
     placed on it with the px positions from content (box / x / y). Smaller screens: normal flow. */

  // Solid orange card glyphs, 24x24 grid (holes use evenodd)
  var JOURNEY_ICONS = {
    graduation: '<path d="M12 3.6 1.2 8.8 12 14l8.3-4v5.3h1.7V9.2L12 3.6Z"/><path d="M5.3 11.9v3.9c0 1.7 3 3.4 6.7 3.4s6.7-1.7 6.7-3.4v-3.9L12 15.2l-6.7-3.3Z"/><path d="M20.3 15.3h1.7l.6 3.3h-2.9l.6-3.3Z"/>',
    globe: '<path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm-1.2 2.2c-1 1.4-1.8 3.3-2.1 5.8H4.4a8 8 0 0 1 6.4-5.8Zm2.4 0a8 8 0 0 1 6.4 5.8h-4.3c-.3-2.5-1.1-4.4-2.1-5.8ZM12 4.6c.9 1.2 1.7 3 2 5.4h-4c.3-2.4 1.1-4.2 2-5.4ZM4.4 12h4.2c.1 2.6.9 4.6 2.2 6.8a8 8 0 0 1-6.4-6.8Zm6.2 0h2.8c-.1 2.3-.6 4-1.4 5.6-.8-1.6-1.3-3.3-1.4-5.6Zm4.8 0h4.2a8 8 0 0 1-6.4 6.8c1.3-2.2 2.1-4.2 2.2-6.8Z"/>',
    user: '<circle cx="12" cy="7.4" r="4.3"/><path d="M3.4 21c0-4.7 3.9-7.6 8.6-7.6s8.6 2.9 8.6 7.6H3.4Z"/>',
    rocket: '<path d="M21 3c-4.9-.3-8.8 1.6-11.5 5.6l-3.6.2L2.8 12l4 1 4.2 4.2 1 4 3.2-3.1.2-3.6C19.4 11.8 21.3 7.9 21 3Zm-5.4 7.3a2 2 0 1 1 0-4 2 2 0 0 1 0 4Z"/><path d="M6.6 15.4c-1.8.3-2.9 2-3.2 5.2 3.2-.3 4.9-1.4 5.2-3.2l-2-2Z"/>',
    store: '<path d="M3.4 3.5h17.2l1.6 5.3a3.2 3.2 0 0 1-5.6 2.4 3.3 3.3 0 0 1-4.6.3 3.3 3.3 0 0 1-4.6-.3A3.2 3.2 0 0 1 1.8 8.8l1.6-5.3Z"/><path d="M3.5 13.4V21h6.2v-5.4h4.6V21h6.2v-7.6a4.9 4.9 0 0 1-3.6-.7 5 5 0 0 1-4.9.3 5 5 0 0 1-4.9-.3 4.9 4.9 0 0 1-3.6.7Z"/>',
    building: '<path d="M2.5 21.5V8.5h5v-6h9v6h5v13H14v-4h-4v4H2.5ZM4.6 10.6v2h2v-2h-2Zm0 4v2h2v-2h-2Zm5-10v2h1.8v-2H9.6Zm3 0v2h1.8v-2h-1.8Zm-3 4v2h1.8v-2H9.6Zm3 0v2h1.8v-2h-1.8Zm-3 4v2h1.8v-2H9.6Zm3 0v2h1.8v-2h-1.8Zm4.8-2v2h2v-2h-2Zm0 4v2h2v-2h-2Z"/>'
  };
  var CANVAS_W = 1672, CANVAS_H = 941;

  function journeyIcon(name, cls) {
    return '<span class="' + cls + '" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor" fill-rule="evenodd">' +
      (JOURNEY_ICONS[name] || JOURNEY_ICONS.rocket) + "</svg></span>";
  }

  // CSS url() needs an absolute address (a relative one is read from the css/ folder)
  function cssUrl(path) {
    return path ? "url(&quot;" + esc(new URL(image(path, 1800), document.baseURI).href) + "&quot;)" : "none";
  }

  function journeyCard(card) {
    var b = card.box || {};
    var cta = card.cta && card.cta.label ? '<a class="jr-card-cta" href="' + link(card.cta.href) + '">' + esc(card.cta.label) + " " + ICONS.arrowUpRight + "</a>" : "";
    return '<article class="jr-card" style="--x:' + (+b.x || 0) + ";--y:" + (+b.y || 0) + ";--w:" + (+b.w || 400) + ";--h:" + (+b.h || 260) +
      ";--photo-at:" + (+card.photoAt || 55) + '%">' +
      '<div class="jr-card-in">' +
      (card.image ? '<img class="jr-photo" src="' + esc(image(card.image, 600)) + '" alt="' + esc(card.imageAlt || "") + '" loading="lazy" decoding="async">' : "") +
      '<div class="jr-copy">' + journeyIcon(card.icon, "jr-icon") +
      "<h3>" + rich(card.title) + "</h3><p>" + esc(card.text) + "</p></div>" + cta +
      "</div></article>";
  }

  function journeyPin(m, i) {
    return '<li class="jr-pin" data-side="' + (/^(left|below)$/.test(m.side) ? m.side : "right") + '" style="--x:' + (+m.x || 0) + ";--y:" + (+m.y || 0) + '">' +
      '<svg class="jr-pin-mark" viewBox="0 0 40 56" aria-hidden="true"><defs><linearGradient id="jrPin' + i + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff9a3c"/><stop offset="1" stop-color="#f25c05"/></linearGradient></defs>' +
      '<ellipse class="jr-pin-glow" cx="20" cy="53" rx="13" ry="3.2"/>' +
      '<path d="M20 2C10.6 2 3.5 9.2 3.5 18.3 3.5 30 20 52 20 52s16.5-22 16.5-33.7C36.5 9.2 29.4 2 20 2Z" fill="url(#jrPin' + i + ')" stroke="#fff" stroke-opacity=".55" stroke-width="1.4"/>' +
      '<circle cx="20" cy="18" r="6.6" fill="#fff"/></svg>' +
      '<span class="jr-pin-label"><b>' + String(i + 1).padStart(2, "0") + "</b>" + esc(m.label) + "</span></li>";
  }

  // "Our Work": three equal glass cards with a browser-framed screenshot of each real project
  function homeWork(section) {
    if (!section || !(section.projects || []).length) return "";
    var s = section;
    // the site itself is never shown as one of its own projects
    var self = String(location.hostname || "").replace(/^www./, "");
    var list = s.projects.filter(function (p) { return !self || String(p.url || "").replace(/^www./, "") !== self; });
    var cards = list.map(function (p) {
      var l = p.link || {}, ext = /^https?:/i.test(l.href || "");
      var btn = l.label ? (l.href ? '<a class="wk-btn" href="' + link(l.href) + '"' + (ext ? ' target="_blank" rel="noopener"' : "") + ">" + esc(l.label) + "</a>"
        : '<span class="wk-btn">' + esc(l.label) + "</span>") : "";
      // whole-page picture: scrollImage, or the same file with "-full" (work/x.jpg -> work/x-full.jpg);
      // if that file is missing the normal screenshot is shown instead (data-still)
      var full = p.scrollImage || (/assets\/images\/work\/[a-z0-9-]+\.jpg$/.test(p.image || "") ? p.image.replace(/\.jpg$/, "-full.jpg") : "");
      return '<article class="wk-card">' +
        '<div class="wk-browser"><div class="wk-bar" aria-hidden="true"><i></i><i></i><i></i><span>' + esc(p.url) + "</span></div>" +
        (full
          ? '<div class="wk-view"><img class="wk-page" data-full="' + esc(full) + '" data-still="' + esc(image(p.image, 1200)) + '" alt="' + esc(p.title) + ' website" loading="lazy" decoding="async"></div>'
          : '<img src="' + esc(image(p.image, 1200)) + '" alt="' + esc(p.title) + ' website" loading="lazy" decoding="async">') + "</div>" +
        '<div class="wk-body"><p class="wk-kind">' + esc(p.kind) + "</p><h3>" + esc(p.title) + '</h3><p class="wk-desc">' + esc(p.text) + "</p>" +
        '<p class="wk-did">' + esc(s.doneLabel) + '</p><ul class="wk-tags">' + (p.done || []).map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul>" +
        btn + "</div></article>";
    }).join("");
    var b = s.button || {};
    return '<section class="wk-sec"><div class="wk-wrap"><div class="wk-head"><div><p class="wk-eyebrow">' + esc(s.eyebrow) + "</p><h2>" + rich(s.title) + '</h2><p class="wk-lead">' + esc(s.text) + "</p></div>" +
      (b.label ? '<a class="wk-btn wk-ghost" href="' + link(b.href) + '">' + esc(b.label) + "</a>" : "") + "</div>" +
      '<div class="wk-grid" style="--wk-n:' + Math.min(3, list.length) + '">' + cards + "</div></div></section>";
  }

  function homeJourney(section) {
    if (!section) return "";
    var bg = section.background || {};
    var style = "--jr-bg:" + cssUrl(bg.image) + ";--jr-bg-sm:" + cssUrl(bg.imageSmall || bg.image) +
      (bg.color ? ";--jr-color:" + esc(bg.color) : "") +
      (bg.gradientTop ? ";--jr-top:" + esc(bg.gradientTop) : "");

    var intro = '<div class="jr-intro">' +
      (section.eyebrow ? '<p class="jr-eyebrow"><span aria-hidden="true"></span>' + esc(section.eyebrow) + "</p>" : "") +
      "<h2>" + rich(section.title) + "</h2>" +
      (section.paragraphs || []).map(function (p) { return '<p class="jr-text">' + esc(p) + "</p>"; }).join("") + "</div>";

    var pins = (section.milestones || []).length ?
      '<ol class="jr-milestones" aria-label="Your journey">' + section.milestones.map(journeyPin).join("") + "</ol>" : "";

    var cards = '<div class="jr-cards">' + (section.cards || []).map(journeyCard).join("") + "</div>";

    return '<section class="journey" style="' + style + '">' +
      '<div class="jr-stage" style="--cw:' + CANVAS_W + ";--ch:" + CANVAS_H + '">' + intro + pins + cards + "</div></section>";
  }

  /* ---------- Homepage "What We Build" section ----------
     Desktop: a 1671 x 941 canvas (the background image). Cards, their pictures and the
     numbered markers sit at canvas px from content; the orange path is a smooth curve
     drawn through path.start, every marker and path.end. Smaller screens: a vertical timeline. */

  var BUILD_W = 1671, BUILD_H = 941;

  // Catmull-Rom curve through the points, as SVG cubic Bezier segments
  function smoothPath(pts) {
    if (pts.length < 2) return "";
    var d = "M" + pts[0][0] + " " + pts[0][1];
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      d += "C" + (p1[0] + (p2[0] - p0[0]) / 6).toFixed(1) + " " + (p1[1] + (p2[1] - p0[1]) / 6).toFixed(1) + " " +
        (p2[0] - (p3[0] - p1[0]) / 6).toFixed(1) + " " + (p2[1] - (p3[1] - p1[1]) / 6).toFixed(1) + " " + p2[0] + " " + p2[1];
    }
    return d;
  }

  function pct(v, total) { return (+v / total * 100).toFixed(3) + "%"; }

  function buildPathSvg(path, cards) {
    path = path || {};
    var pts = [];
    if (path.start) pts.push(path.start.map(Number));
    cards.forEach(function (c) { if (c.marker) pts.push([+c.marker.x, +c.marker.y]); });
    if (path.end) pts.push(path.end.map(Number));
    var colors = path.colors && path.colors.length ? path.colors : ["#FFC93C", "#FF7A00"];
    var stops = '<stop offset="0" stop-color="' + esc(colors[0]) + '" stop-opacity="0"/>' +
      colors.map(function (c, i) {
        return '<stop offset="' + (0.04 + 0.92 * i / Math.max(1, colors.length - 1)).toFixed(3) + '" stop-color="' + esc(c) + '"/>';
      }).join("") + '<stop offset="1" stop-color="' + esc(colors[colors.length - 1]) + '" stop-opacity="0"/>';
    var d = smoothPath(pts), w = +path.width || 5;
    var f = path.flag;
    var flag = f ? '<g class="wb-flag" transform="translate(' + (+f.x) + " " + (+f.y) + ')">' +
      '<path d="M0 0V-66" stroke="#2a2522" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M1.5 -66C14 -60 24 -70 50 -58C36 -52 30 -44 34 -38C18 -46 12 -34 1.5 -40Z" fill="' + esc(f.color || "#FF7A00") + '"/></g>' : "";
    return '<svg class="wb-path" viewBox="0 0 ' + BUILD_W + " " + BUILD_H + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<defs><linearGradient id="wbLine" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="' + BUILD_W + '" y2="0">' + stops + "</linearGradient>" +
      '<filter id="wbGlow" x="-5%" y="-50%" width="110%" height="200%"><feGaussianBlur stdDeviation="6"/></filter></defs>' +
      '<path d="' + d + '" fill="none" stroke="url(#wbLine)" stroke-width="' + (w * 3.2) + '" opacity=".35" filter="url(#wbGlow)"/>' +
      '<path d="' + d + '" fill="none" stroke="url(#wbLine)" stroke-width="' + w + '" stroke-linecap="round"/>' + flag + "</svg>";
  }

  function buildCard(card) {
    var b = card.box || {}, ib = card.imageBox || {};
    var w = +b.w || 270, h = +b.h || 270;
    var imgStyle = "left:" + pct((+ib.x || 0) - (+b.x || 0), w) + ";top:" + pct((+ib.y || 0) - (+b.y || 0), h) +
      ";width:" + pct(+ib.w || w * 0.6, w) + ";height:" + pct(+ib.h || h * 0.35, h);
    return '<article class="wb-card" style="--x:' + (+b.x || 0) + ";--y:" + (+b.y || 0) + ";--w:" + w + ";--h:" + h + (card.textWidth ? ";--tw:" + (+card.textWidth) : "") + '">' +
      (card.image ? '<img class="wb-img" style="' + imgStyle + '" src="' + esc(image(card.image, 400)) + '" alt="' + esc(card.imageAlt || "") + '" loading="lazy" decoding="async">' : "") +
      '<span class="wb-num" aria-hidden="true">' + esc(card.number) + "</span>" +
      "<h3>" + rich(card.title) + '</h3><span class="wb-bar" aria-hidden="true"></span><p>' + esc(card.text) + "</p></article>";
  }

  function homeBuild(section) {
    if (!section) return "";
    var bg = section.background || {};
    var cards = section.cards || [];
    var style = "--wb-bg:" + cssUrl(bg.image) + ";--wb-bg-sm:" + cssUrl(bg.imageSmall || bg.image) +
      (bg.color ? ";--wb-color:" + esc(bg.color) : "") +
      (bg.gradientTop ? ";--wb-top:" + esc(bg.gradientTop) : "") +
      (bg.gradientBottom ? ";--wb-bottom:" + esc(bg.gradientBottom) : "");
    var markers = cards.filter(function (c) { return c.marker; }).map(function (c) {
      return '<span class="wb-marker" style="left:' + pct(c.marker.x, BUILD_W) + ";top:" + pct(c.marker.y, BUILD_H) + '" aria-hidden="true">' + esc(c.number) + "</span>";
    }).join("");
    return '<section class="build" style="' + style + '"><div class="wb-stage" style="--cw:' + BUILD_W + ";--ch:" + BUILD_H + '">' +
      '<div class="wb-intro">' + (section.eyebrow ? '<p class="wb-eyebrow"><span aria-hidden="true"></span>' + esc(section.eyebrow) + "</p>" : "") +
      "<h2>" + rich(section.title) + "</h2>" + (section.text ? '<p class="wb-text">' + esc(section.text) + "</p>" : "") + "</div>" +
      buildPathSvg(section.path, cards) + '<div class="wb-markers">' + markers + "</div>" +
      '<div class="wb-cards">' + cards.map(buildCard).join("") + "</div></div></section>";
  }

  /* ---------- Homepage "Why Choose Squared Creation" section ----------
     Desktop: a 1670 x 941 canvas (the background image). Six glass boxes, the centre picture
     and the connector lines / dots sit at canvas px from content. Smaller screens: stacked. */

  var WHY_W = 1670, WHY_H = 941;

  // line breaks that phones can hide without gluing words together
  function softRich(v) { return rich(v).replace(/<br>/g, "<br> "); }

  function svgPathData(d) { return /^[MmLlCcSsQqTtHhVvZz0-9.,\s-]+$/.test(String(d || "")) ? String(d) : ""; }

  function whyBox(b) {
    var r = b.box || {};
    var vars = "--x:" + (+r.x || 0) + ";--y:" + (+r.y || 0) + ";--w:" + (+r.w || 440) + ";--h:" + (+r.h || 195) +
      (b.titleSize ? ";--hs:" + (+b.titleSize) : "") + (b.textSize ? ";--ts:" + (+b.textSize) : "") +
      (b.textWidth ? ";--tw:" + (+b.textWidth) : "") + (b.lineHeight ? ";--lh:" + (+b.lineHeight) : "");
    return '<article class="wy-box" style="' + vars + '"><h3>' + softRich(b.title) + '</h3><span class="wy-bar" aria-hidden="true"></span><p>' + softRich(b.text) + "</p></article>";
  }

  function homeWhy(section) {
    if (!section) return "";
    var bg = section.background || {}, vis = section.visual || {}, ln = section.line || {};
    var boxes = section.boxes || [];
    var style = "--wy-bg:" + cssUrl(bg.image) + ";--wy-bg-sm:" + cssUrl(bg.imageSmall || bg.image) +
      (bg.color ? ";--wy-color:" + esc(bg.color) : "") +
      (bg.gradientTop ? ";--wy-top:" + esc(bg.gradientTop) : "") +
      (bg.gradientBottom ? ";--wy-bottom:" + esc(bg.gradientBottom) : "");
    var color = esc(ln.color || "#FF7A00"), node = esc(ln.node || ln.color || "#FF8A1E"), lw = +ln.width || 2.4;
    var lines = boxes.map(function (b) {
      var d = svgPathData(b.line), n = b.node;
      return (d ? '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="' + lw * 3 + '" opacity=".14" stroke-linecap="round"/>' +
        '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="' + lw + '" stroke-linecap="round"/>' : "") +
        (n ? '<circle cx="' + (+n.x) + '" cy="' + (+n.y) + '" r="11" fill="' + node + '" opacity=".22"/><circle cx="' + (+n.x) + '" cy="' + (+n.y) + '" r="6.5" fill="url(#wyNode)"/>' : "");
    }).join("");
    var vb = vis.box || {};
    var visual = vis.image ? '<img class="wy-visual" src="' + esc(image(vis.image, 1400)) + '" alt="' + esc(vis.imageAlt || "") + '" loading="lazy" decoding="async" style="--x:' +
      (+vb.x || 0) + ";--y:" + (+vb.y || 0) + ";--w:" + (+vb.w || 660) + ";--h:" + (+vb.h || 580) + '">' : "";
    return '<section class="why-cre" style="' + style + '"><div class="wy-stage" style="--cw:' + WHY_W + ";--ch:" + WHY_H + '">' +
      '<div class="wy-intro">' + (section.eyebrow ? '<p class="wy-eyebrow"><span aria-hidden="true"></span>' + esc(section.eyebrow) + '<span aria-hidden="true"></span></p>' : "") +
      "<h2>" + rich(section.title) + "</h2>" + (section.text ? '<p class="wy-text">' + softRich(section.text) + "</p>" : "") + "</div>" +
      visual +
      '<svg class="wy-lines" viewBox="0 0 ' + WHY_W + " " + WHY_H + '" preserveAspectRatio="none" aria-hidden="true"><defs>' +
      '<radialGradient id="wyNode" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#ffc06a"/><stop offset="1" stop-color="' + node + '"/></radialGradient></defs>' + lines + "</svg>" +
      '<div class="wy-boxes">' + boxes.map(whyBox).join("") + "</div></div></section>";
  }

  /* ---------- Homepage "What Makes Squared Creation Different?" section ----------
     Desktop: a 1774 x 887 canvas (the background image) with four tinted glass cards at
     canvas px from content. Smaller screens: 2 columns, then 1. */

  var DIFF_W = 1774, DIFF_H = 887;
  function cssColor(v) { return /^#[0-9a-f]{3,8}$/i.test(String(v || "")) ? v : ""; }

  function differentCard(card) {
    var b = card.box || {}, ib = card.imageBox || {}, w = +b.w || 390, h = +b.h || 560;
    var t = card.tint || [], vars = "--x:" + (+b.x || 0) + ";--y:" + (+b.y || 0) + ";--w:" + w + ";--h:" + h;
    ["--t1", "--t2", "--t3"].forEach(function (name, i) { if (cssColor(t[i])) vars += ";" + name + ":" + t[i]; });
    if (cssColor(card.edge)) vars += ";--edge:" + card.edge;
    if (card.titleSize) vars += ";--hs:" + (+card.titleSize);
    if (card.textSize) vars += ";--ts:" + (+card.textSize);
    if (card.lineHeight) vars += ";--lh:" + (+card.lineHeight);
    var imgStyle = "left:" + pct((+ib.x || 0) - (+b.x || 0), w) + ";top:" + pct((+ib.y || 0) - (+b.y || 0), h) +
      ";width:" + pct(+ib.w || w, w) + ";height:" + pct(+ib.h || h * 0.45, h);
    return '<article class="df-card" style="' + vars + '">' +
      (card.image ? '<img class="df-img" style="' + imgStyle + '" src="' + esc(image(card.image, 800)) + '" alt="' + esc(card.imageAlt || "") + '" loading="lazy" decoding="async">' : "") +
      '<div class="df-copy"><h3>' + softRich(card.title) + '</h3><span class="df-bar" aria-hidden="true"></span><p>' + softRich(card.text) + "</p></div></article>";
  }

  /* ---------- Homepage "Our Work, Growth & Trust": the design image itself (laptop: full image; phone: heading + four pieces in 2 x 2). Motion: js/home-trust.js ---------- */
  function homeTrust(section) {
    if (!section || !(section.stats || []).length) return "";
    var title = String(section.title || "").replace(/\*/g, ""), dir = "assets/images/trust/";
    var label = function (x) { return (+x.number || 0) + (x.suffix || "") + " " + String(x.label || "").replace(/\n/g, " "); };
    var alt = section.stats.slice(0, 4).map(label).join(", ");
    var img = function (f, w, h, cls, al) { return '<img class="' + cls + '" src="' + dir + f + '" width="' + w + '" height="' + h + '" alt="' + esc(al || "") + '" loading="lazy" decoding="async">'; };
    var tiles = [1, 2, 3, 4].map(function (n, i) { return img("trust-" + n + ".jpg", 450, 370, "gt-tile", label(section.stats[i] || {})).replace('class="gt-tile"', 'class="gt-tile" style="--i:' + i + '"'); }).join("");
    return '<section class="gt" aria-label="' + esc(title) + '">' +
      '<h2 class="gt-sr">' + esc(title) + "</h2>" + (section.text ? '<p class="gt-sr">' + esc(section.text) + "</p>" : "") +
      '<div class="gt-wide">' + img("trust.jpg", 1920, 819, "gt-full", title + " - " + alt) + "</div>" +
      '<div class="gt-narrow">' + img("trust-head.jpg", 1120, 225, "gt-headimg", title) + '<div class="gt-grid">' + tiles + "</div></div></section>";
  }

  function homeDifferent(section) {
    if (!section) return "";
    var bg = section.background || {}, glass = section.glass || {};
    var style = "--df-bg:" + cssUrl(bg.image) + ";--df-bg-sm:" + cssUrl(bg.imageSmall || bg.image) +
      (cssColor(bg.color) ? ";--df-color:" + bg.color : "") +
      (cssColor(bg.gradientTop) ? ";--df-top:" + bg.gradientTop : "") +
      (cssColor(bg.gradientBottom) ? ";--df-bottom:" + bg.gradientBottom : "") +
      (glass.opacity != null ? ";--df-alpha:" + Math.round(Math.min(1, Math.max(0, +glass.opacity)) * 100) + "%" : "") +
      (glass.blur != null ? ";--df-blur:" + (+glass.blur || 0) + "px" : "");
    var ch = +section.canvasHeight || DIFF_H; // shorter canvas = less empty space under the cards, same card sizes
    return '<section class="different" style="' + style + '"><div class="df-stage" style="--cw:' + DIFF_W + ";--ch:" + ch + '">' +
      '<h2 class="df-title"><span class="df-dash" aria-hidden="true"></span><span class="df-title-text">' + rich(section.title) + '</span><span class="df-dash" aria-hidden="true"></span></h2>' +
      '<div class="df-cards">' + (section.cards || []).map(differentCard).join("") + "</div></div></section>";
  }

  /* ---------- Homepage "Our Working Process" (zigzag glass flow, reusable) ----------
     A 1752 x 897 canvas (the background image), four tinted glass cards
     up-down-up-down at canvas px from content, orange connectors drawn from each node.
     Smaller screens: a vertical list with a line on the left. */

  var FLOW_W = 1752, FLOW_H = 897;

  function flowCard(card) {
    var b = card.box || {};
    var t = card.tint || [], vars = "--x:" + (+b.x || 0) + ";--y:" + (+b.y || 0) + ";--w:" + (+b.w || 350) + ";--h:" + (+b.h || 400);
    ["--t1", "--t2", "--t3"].forEach(function (name, i) { if (cssColor(t[i])) vars += ";" + name + ":" + t[i]; });
    if (cssColor(card.edge)) vars += ";--edge:" + card.edge;
    if (cssColor(card.titleColor)) vars += ";--title-c:" + card.titleColor;
    if (card.titleSize) vars += ";--hs:" + (+card.titleSize);
    if (card.textSize) vars += ";--ts:" + (+card.textSize);
    if (card.lineHeight) vars += ";--lh:" + (+card.lineHeight);
    var gb = card.glassBox || {}, glass = "";
    if (card.glassImage) {
      var bx = +b.x || 0, by = +b.y || 0, bw = +b.w || 350, bh = +b.h || 400;
      glass = '<img class="fl-glass" src="' + esc(image(card.glassImage, 800)) + '" alt="" aria-hidden="true" decoding="async" style="left:' +
        pct((+gb.x || bx) - bx, bw) + ";top:" + pct((+gb.y || by) - by, bh) + ";width:" + pct(+gb.w || bw, bw) + ";height:" + pct(+gb.h || bh, bh) + '">';
    }
    return '<li class="fl-card' + (glass ? " has-glass" : "") + '" style="' + vars + '">' + glass +
      (card.number ? '<span class="fl-num">' + esc(card.number) + "</span>" : "") +
      "<h3>" + softRich(card.title) + '</h3><span class="fl-bar" aria-hidden="true"></span><p>' + softRich(card.text) + "</p></li>";
  }

  function homeFlow(section, cls) {
    if (!section) return "";
    var bg = section.background || {}, glass = section.glass || {}, ln = section.line || {};
    var cards = section.cards || [];
    // spread (> 1): wider gaps between the cards, card sizes unchanged. Every card moves by
    // centre * (spread - 1); each connector is stretched between its two cards' moves.
    var k = Math.max(1, +section.spread || 1), W = Math.round(FLOW_W * k);
    if (k > 1) {
      var offs = cards.map(function (c) { var b = c.box || {}; return ((+b.x || 0) + (+b.w || 350) / 2) * (k - 1); });
      cards = cards.map(function (c, i) {
        var o = offs[i], o2 = offs[i + 1] != null ? offs[i + 1] : o, n = JSON.parse(JSON.stringify(c));
        if (n.box) n.box.x = (+n.box.x || 0) + o;
        if (n.glassBox) n.glassBox.x = (+n.glassBox.x || 0) + o;
        if (n.node) n.node.x = (+n.node.x || 0) + o;
        var d = svgPathData(c.line);
        if (d) {
          var nums = d.match(/-?\d*\.?\d+/g) || [], xs = +nums[0], xe = +nums[nums.length - 2], idx = 0;
          n.line = d.replace(/-?\d*\.?\d+/g, function (v) {
            var isX = idx++ % 2 === 0; if (!isX) return v;
            var x = +v, t = xe !== xs ? (x - xs) / (xe - xs) : 0;
            return String(Math.round((x + o + t * (o2 - o)) * 10) / 10);
          });
        }
        return n;
      });
    }
    var style = "--fl-bg:" + cssUrl(bg.image) + ";--fl-bg-sm:" + cssUrl(bg.imageSmall || bg.image) +
      (cssColor(bg.color) ? ";--fl-color:" + bg.color : "") +
      (cssColor(bg.gradientTop) ? ";--fl-top:" + bg.gradientTop : "") +
      (cssColor(bg.gradientBottom) ? ";--fl-bottom:" + bg.gradientBottom : "") +
      (glass.opacity != null ? ";--fl-alpha:" + Math.round(Math.min(1, Math.max(0, +glass.opacity)) * 100) + "%" : "") +
      (glass.blur != null ? ";--fl-blur:" + (+glass.blur || 0) + "px" : "");
    var color = cssColor(ln.color) || "#FF7A00", lw = +ln.width || 3, gid = String(cls || "flow").replace(/[^a-z0-9-]/gi, "");
    var lines = cards.map(function (c) {
      var d = svgPathData(c.line), n = c.node;
      return (d ? '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="' + lw * 3 + '" opacity=".12" stroke-linecap="round"/>' +
        '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="' + lw + '" stroke-linecap="round"/>' : "") +
        (n ? '<circle cx="' + (+n.x) + '" cy="' + (+n.y) + '" r="15" fill="' + color + '" opacity=".16"/><circle cx="' + (+n.x) + '" cy="' + (+n.y) + '" r="8.5" fill="url(#flNode-' + gid + ')"/>' : "");
    }).join("");
    var ch = +section.canvasHeight || FLOW_H; // shorter canvas = less empty space under the cards, same card sizes
    return '<section class="flow ' + esc(cls || "") + '" style="' + style + '"><div class="fl-stage" style="--cw:' + W + ";--ch:" + ch + ";--k:" + k + '">' +
      '<div class="fl-intro">' + (section.eyebrow ? '<p class="fl-eyebrow"><span aria-hidden="true"></span>' + esc(section.eyebrow) + '<span aria-hidden="true"></span></p>' : "") +
      "<h2>" + rich(section.title) + "</h2>" + (section.text ? '<p class="fl-text">' + softRich(section.text) + "</p>" : "") + "</div>" +
      '<svg class="fl-lines" viewBox="0 0 ' + W + " " + ch + '" preserveAspectRatio="none" aria-hidden="true"><defs>' +
      '<radialGradient id="flNode-' + gid + '" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#ffd08a"/><stop offset=".45" stop-color="#ff9a2e"/><stop offset="1" stop-color="' + color + '"/></radialGradient></defs>' + lines + "</svg>" +
      '<ol class="fl-cards">' + cards.map(flowCard).join("") + "</ol></div></section>";
  }

  /* ---------- Homepage "Frequently Asked Questions" (glass accordion) ----------
     Desktop: a 1755 x 896 canvas; intro on the left, eight glass rows on the right. Each row's
     glass is a picture (glassImage) drawn as a 9-slice border image, so it keeps its corners and
     edges while the row grows to show the answer. Without a picture the glass is CSS (tint / edge). */

  function faqRow(item, i) {
    var t = item.tint || [], vars = "";
    if (item.glassImage) vars += "--img:" + cssUrl(item.glassImage);
    if (cssColor(t[0])) vars += ";--t1:" + t[0];
    if (cssColor(t[1])) vars += ";--t2:" + t[1];
    if (cssColor(item.edge)) vars += ";--edge:" + item.edge;
    var id = "fx-" + (i + 1);
    return '<div class="fx-item' + (item.glassImage ? " has-img" : "") + '" style="' + vars + '">' +
      '<h3 class="fx-h"><button type="button" class="fx-q" id="' + id + '-q" aria-expanded="false" aria-controls="' + id + '-a">' +
      '<span class="fx-num">' + esc(item.number || String(i + 1).padStart(2, "0") + ".") + "</span>" +
      '<span class="fx-div" aria-hidden="true"></span><span class="fx-text">' + esc(item.q) + "</span>" +
      '<span class="fx-btn" aria-hidden="true"></span></button></h3>' +
      '<div class="fx-a" id="' + id + '-a" role="region" aria-labelledby="' + id + '-q"><div><p>' + esc(item.a) + "</p></div></div></div>";
  }

  function homeFaq(section) {
    if (!section) return "";
    var bg = section.background || {}, glass = section.glass || {}, btn = section.button || {};
    var style = "--fx-bg:" + cssUrl(bg.image) + ";--fx-bg-sm:" + cssUrl(bg.imageSmall || bg.image) +
      (cssColor(bg.color) ? ";--fx-color:" + bg.color : "") +
      (cssColor(bg.gradientTop) ? ";--fx-top:" + bg.gradientTop : "") +
      (cssColor(bg.gradientBottom) ? ";--fx-bottom:" + bg.gradientBottom : "") +
      (glass.opacity != null ? ";--fx-alpha:" + Math.round(Math.min(1, Math.max(0, +glass.opacity)) * 100) + "%" : "") +
      (glass.blur != null ? ";--fx-blur:" + (+glass.blur || 0) + "px" : "") +
      (cssColor(btn.color) ? ";--fx-plus:" + btn.color : "") +
      (cssColor(btn.background) ? ";--fx-btn-bg:" + btn.background : "");
    return '<section class="faqx" style="' + style + '"><div class="fx-stage">' +
      '<div class="fx-intro"><span class="fx-dash" aria-hidden="true"></span><h2>' + rich(section.title) + "</h2>" +
      (section.text ? '<p class="fx-text-intro">' + softRich(section.text) + "</p>" : "") + "</div>" +
      '<div class="fx-list">' + (section.items || []).map(faqRow).join("") + "</div></div></section>";
  }

  /* ---------- About page (recreated from a 1024 px wide reference; sizes n * --u in css/cms.css) ---------- */

  // orange line icons, 24 x 24
  var ABOUT_ICONS = {
    team: '<circle cx="12" cy="7.5" r="3"/><circle cx="5.5" cy="9" r="2.3"/><circle cx="18.5" cy="9" r="2.3"/><path d="M6.5 19.5v-1.3a5.5 5.5 0 0 1 11 0v1.3M1.8 18v-.8a3.7 3.7 0 0 1 5-3.4M22.2 18v-.8a3.7 3.7 0 0 0-5-3.4"/>',
    sprout: '<path d="M12 21v-9"/><path d="M12 12c0-4 2.6-7 7-7 0 4.3-2.8 7-7 7Z"/><path d="M12 14.5C12 11 9.7 8.5 5.5 8.5c0 3.8 2.4 6 6.5 6Z"/>',
    chart: '<path d="M4 20h17"/><path d="M6 20v-4M10.5 20v-7M15 20v-10M19.5 20V6"/><path d="M5 11 10 7l3.5 2.5L20 4"/><path d="M16.5 4H20v3.5"/>',
    bulb: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.4 1.1 2.2v.5h5V16c0-.8.4-1.6 1.1-2.2A6 6 0 0 0 12 3Z"/><path d="M12 0v1M4 3l.8.8M20 3l-.8.8M1 10h1M22 10h1"/>',
    target: '<circle cx="11" cy="13" r="8"/><circle cx="11" cy="13" r="4.5"/><circle cx="11" cy="13" r="1.2"/><path d="m11 13 8-8M16 5h3v3"/>',
    laptop: '<rect x="4" y="5" width="16" height="11" rx="1.5"/><path d="M2 19.5h20l-1.5-3.5h-17Z"/>',
    handplant: '<path d="M12 12V7"/><path d="M12 8c0-2.5 1.7-4.5 4.5-4.5 0 2.7-1.8 4.5-4.5 4.5ZM12 9.5C12 7.3 10.5 5.5 8 5.5c0 2.3 1.6 4 4 4Z"/><path d="M2 15.5h3.5l3 2h4a1.5 1.5 0 0 0 0-3h-3"/><path d="M8.5 17.5h6.2l5.6-3.1a1.6 1.6 0 0 1 1.7 2.7L15 21.5H8L5.5 20H2"/>',
    trust: '<path d="M12 2.5 4.5 5.5v6c0 4.6 3.2 8.6 7.5 10 4.3-1.4 7.5-5.4 7.5-10v-6Z"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
    responsibility: '<rect x="5" y="4" width="14" height="17.5" rx="2"/><path d="M9 4V2.5h6V4"/><path d="m8.5 11.5 1.8 1.8 3.2-3.3M8.5 17h7"/>',
    creativity: '<path d="M12 3c-5 0-9 3.6-9 8.2 0 3.3 2.6 5.3 5.4 5.3 1.5 0 2.1 1 2.1 2.3 0 1.4 1 2.2 2.4 2.2 4.6 0 7.1-4.5 7.1-9.5S16.8 3 12 3Z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="11" cy="7.5" r="1.2"/><circle cx="15.5" cy="8.5" r="1.2"/>',
    quality: '<circle cx="12" cy="9" r="6"/><path d="m12 6 1 2 2.2.3-1.6 1.5.4 2.2-2-1-2 1 .4-2.2L8.8 8.3 11 8Z"/><path d="M8.5 14 7 21.5l5-2.5 5 2.5-1.5-7.5"/>',
    signature: '<path d="M3 17c3-1 5.5-5 6.5-9.5.5-2.2-1.6-2.7-2.2-.4-1 4 .2 9.5 2.7 9.5 1.8 0 2.4-3.7 3.6-3.7 1.3 0 .4 3.4 2 3.4 1.2 0 2-1.5 3-2.6"/><path d="M2 21h20"/>'
  };
  function aboutIcon(name, cls) {
    return '<span class="' + (cls || "ab-ic") + '" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
      (ABOUT_ICONS[name] || "") + "</svg></span>";
  }
  function aboutDash() { return '<span class="ab-dash" aria-hidden="true"></span>'; }
  function paras(list, cls) { return (list || []).map(function (p) { return '<p class="' + (cls || "") + '">' + rich(p) + "</p>"; }).join(""); }

  function aboutPage(a) {
    a = a || {};
    var b = a.banner || {}, intro = a.intro || {}, why = a.why || {}, be = a.belief || {}, rq = a.requirements || {},
      th = a.think || {}, pe = a.people || {}, pa = a.partner || {};

    var banner = '<section class="ab-banner" style="--ab-banner:' + cssUrl(b.image) + '"><div class="ab-wrap ab-banner-in">' +
      '<p class="ab-eyebrow">' + esc(b.eyebrow) + "</p><h1>" + softRich(b.title) + '<svg class="ab-swash" viewBox="0 0 200 24" preserveAspectRatio="none" aria-hidden="true"><path d="M3 19C55 6 120 3 197 9M40 22C80 15 130 13 170 15" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/></svg></h1>' +
      (b.text ? '<p class="ab-banner-text">' + esc(b.text) + "</p>" : "") + "</div></section>";

    var introHtml = '<section class="ab-intro"><div class="ab-wrap ab-intro-in"><h2>' + softRich(intro.title) + '</h2><span class="ab-vline" aria-hidden="true"></span><p>' + esc(intro.text) + "</p></div></section>";

    var whyHtml = '<section class="ab-why"><div class="ab-wrap ab-why-in">' +
      '<img class="ab-why-img" src="' + esc(image(why.image, 1000)) + '" alt="' + esc(why.imageAlt || "") + '" loading="lazy" decoding="async">' +
      '<div class="ab-why-copy">' + aboutDash() + "<h2>" + rich(why.title) + '</h2><p class="ab-lead">' + esc(why.lead) + "</p><p>" + esc(why.text) + "</p>" +
      '<ul class="ab-points">' + (why.points || []).map(function (p) { return "<li>" + aboutIcon(p.icon, "ab-box") + "<b>" + softRich(p.title) + "</b></li>"; }).join("") + "</ul></div></div></section>";

    var beliefHtml = '<section class="ab-belief"><div class="ab-wrap">' + aboutDash() + '<p class="ab-kicker">' + esc(be.eyebrow) + "</p>" +
      '<blockquote class="ab-quote"><span class="ab-qmark" aria-hidden="true">“</span>' + rich(be.quote) + "</blockquote>" +
      '<div class="ab-belief-cols">' + paras(be.paragraphs) + "</div></div></section>";

    var reqHtml = '<section class="ab-req"><div class="ab-wrap ab-req-in"><div class="ab-req-copy">' + aboutDash() + "<h2>" + rich(rq.title) + "</h2><p>" + esc(rq.text) + "</p></div>" +
      '<ol class="ab-req-list">' + (rq.items || []).map(function (it, i) {
        return '<li><span class="ab-req-num">' + String(i + 1).padStart(2, "0") + "</span><div><h3>" + esc(it.title) + "</h3><p>" + esc(it.text) + "</p></div></li>";
      }).join("") + "</ol></div></section>";

    // dashed connectors between the circles: curve up, down, up (like the reference)
    var thinkHtml = '<section class="ab-think" style="--ab-think:' + cssUrl(th.background) + '"><div class="ab-wrap">' + aboutDash() + "<h2>" + rich(th.title) + "</h2><p class=\"ab-sub\">" + esc(th.text) + "</p>" +
      '<ol class="ab-steps">' + (th.steps || []).map(function (s, i) {
        var arrow = i ? '<svg class="ab-arrow ' + (i % 2 ? "up" : "down") + '" viewBox="0 0 120 30" aria-hidden="true"><path d="M4 ' + (i % 2 ? "22C40 4 80 4 112 18" : "8C40 26 80 26 112 12") + '" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="6 6" stroke-linecap="round"/><path d="' + (i % 2 ? "M104 12l9 6-10 3" : "M103 6l10 6-9 6") + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>' : "";
        return "<li>" + arrow + aboutIcon(s.icon, "ab-circle") + "<h3>" + softRich(s.title) + "</h3><p>" + esc(s.text) + "</p></li>";
      }).join("") + "</ol></div></section>";

    var peopleHtml = '<section class="ab-people"><div class="ab-wrap ab-people-in">' +
      '<img class="ab-people-img" src="' + esc(image(pe.image, 1000)) + '" alt="' + esc(pe.imageAlt || "") + '" loading="lazy" decoding="async">' +
      '<div class="ab-people-copy">' + aboutDash() + "<h2>" + rich(pe.title) + "</h2>" + paras(pe.paragraphs) + "</div></div>" +
      '<div class="ab-wrap"><div class="ab-partner">' + aboutIcon("signature", "ab-sign") + '<div class="ab-partner-copy"><h3>' + rich(pa.title) + "</h3><p>" + esc(pa.text) + '</p></div><span class="ab-vline" aria-hidden="true"></span>' +
      (pa.button ? '<a class="ab-partner-btn" href="' + link(pa.button.href) + '">' + esc(pa.button.label) + " " + ICONS.arrowUpRight + "</a>" : "") + "</div></div></section>";

    return '<div class="about-page">' + banner + introHtml + whyHtml + beliefHtml + reqHtml + thinkHtml + peopleHtml + "</div>";
  }

  function plainCard(title, text, extra) {
    return '<article class="plain-card"><h3>' + rich(title) + "</h3><p>" + rich(text) + "</p>" + (extra || "") + "</article>";
  }

  /* address of a service page: website-development -> website-development-services (same rule as app/urls.php) */
  function svcPath(slug) { slug = String(slug || ""); return /-services$/.test(slug) ? slug : slug + "-services"; }

  function faqItem(item) {
    return "<details><summary>" + esc(item.q) + "</summary><p>" + esc(item.a) + "</p></details>";
  }

  function processSteps(steps) {
    return '<div class="process-steps">' + (steps || []).map(function (step, i) {
      return '<div class="step"><span aria-hidden="true">' + esc(step.icon) + "</span><b>" + String(i + 1).padStart(2, "0") +
        "</b><p>" + rich(step.short || step.title) + "</p></div>" +
        (i < steps.length - 1 ? '<i class="step-arrow" aria-hidden="true">→</i>' : "");
    }).join("") + "</div>";
  }

  function cta(data, override) {
    // "Have an Idea? Let's Make It Happen." — cream band, script word like the hero, charcoal button like the header
    // override: a page can pass its own CTA content (same design), e.g. the About page with two buttons
    var c = override || data.cta || {}, btn = c.button || c.primary;
    var buttons = c.buttons || (btn ? [btn] : []);
    var script = c.script ? ' <span class="cta-script">' + SCRIPT_SPARK + "<span>" + esc(c.script) + "</span>" + SCRIPT_SWASH + "</span>" : "";
    return '<section class="cta"><div class="cta-in"><div class="cta-copy"><h2>' + rich(c.title) + script + "</h2>" +
      (c.text ? "<p>" + esc(c.text) + "</p>" : "") + "</div>" +
      (buttons.length ? '<div class="cta-btns">' + buttons.map(function (b, i) {
        return '<a class="' + (i ? "cta-outline" : "cta-talk") + '" href="' + link(b.href) + '">' + esc(b.label) + (i ? "" : " " + ICONS.arrowUpRight) + "</a>";
      }).join("") + "</div>" : "") +
      "</div></section>";
  }

  /* ---------- Services page (from the 1024 px reference) ---------- */
  var SVC_ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h13M13 6.5 18.5 12 13 17.5"/></svg>';

  // The banner (hero) picture of a card's own detail page, so each card shows the same picture as its banner.
  function serviceBanner(href, services) {
    // card link: new address "website-development-services" or the old "services/website-development"
    var h = String(href || "").replace(/^\/+|\/+$/g, ""), m = /^services\/([a-z0-9-]+)$/.exec(h);
    for (var i = 0; i < (services || []).length; i++) {
      var s = services[i];
      if (m ? s.slug === m[1] : svcPath(s.slug) === h) return s.heroImage || (s.page && s.page.hero && s.page.hero.image) || (s.hero && s.hero.image) || "";
    }
    return "";
  }

  function servicesPage(sp, services) {
    sp = sp || {};
    var b = sp.banner || {}, c = sp.cta || {}, cards = sp.cards || [];
    var tones = ["orange", "purple", "blue", "green", "amber", "pink", "teal"];
    var lastRow = cards.length % 3 === 0 ? 0 : cards.length % 3; // the short last row gets wider cards, centred

    var title = rich(b.title).replace(/<em>(.*?)<\/em>/, '<em><span>$1</span><svg viewBox="0 0 200 14" preserveAspectRatio="none" aria-hidden="true"><path d="M3 9C60 3 140 2 197 6" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/></svg></em>');
    var banner = '<section class="svp-banner">' +
      (b.image ? '<img class="svp-banner-img" src="' + esc(image(b.image, 2000)) + '" alt="' + esc(b.imageAlt || "") + '" decoding="async" fetchpriority="high">' : "") +
      '<div class="svp-wrap svp-banner-in">' +
      '<p class="svp-eyebrow">' + esc(b.eyebrow) + "</p><h1>" + title + "</h1>" +
      (b.text ? '<p class="svp-banner-text">' + esc(b.text) + "</p>" : "") +
      '<div class="svp-btns">' +
      (b.primary && b.primary.label ? '<a class="svp-btn-o" href="' + link(b.primary.href) + '">' + esc(b.primary.label) + " " + SVC_ARROW + "</a>" : "") +
      (b.secondary && b.secondary.label ? '<a class="svp-btn-w" href="' + link(b.secondary.href) + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="1.5"/><path d="M3.5 9.5h17M8 3v4M16 3v4M7.5 13h2M11 13h2M14.5 13h2M7.5 16.5h2M11 16.5h2"/></svg>' + esc(b.secondary.label) + "</a>" : "") +
      "</div></div></section>";

    var grid = '<section class="svp-grid-sec" id="all-services"><div class="svp-wrap"><div class="svp-grid' + (lastRow ? " last-" + lastRow : "") + '">' + cards.map(function (s, i) {
      var tone = tones.indexOf(s.tone) !== -1 ? s.tone : "orange";
      var tag = s.href ? "a" : "div", heroPic = serviceBanner(s.href, services), pic = heroPic || s.image;
      return "<" + tag + ' class="svp-card t-' + tone + '"' + (s.href ? ' href="' + link(s.href) + '"' : "") + ">" +
        (pic ? '<img class="svp-img' + (heroPic ? " svp-img-banner" : "") + '" src="' + esc(image(pic, 1400)) + '" alt="' + esc(s.imageAlt || String(s.title || "").replace(/\n/g, " ")) + '" loading="lazy" decoding="async">' : "") +
        '<div class="svp-body">' +
        '<span class="svp-num">' + String(i + 1).padStart(2, "0") + "</span>" +
        "<h2>" + rich(s.title) + "</h2><p>" + esc(s.text) + "</p></div>" +
        '<span class="svp-go" aria-hidden="true">' + SVC_ARROW + "</span></" + tag + ">";
    }).join("") + "</div></div></section>";

    var ctaHtml = '<section class="svp-cta-sec"><div class="svp-wrap"><div class="svp-cta">' +
      '<span class="svp-rocket" aria-hidden="true"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M28.5 8.5C35 5 41 5.5 42.5 5.5c0 1.5.5 7.5-3 14L27 32l-11-11Z"/><circle cx="32" cy="16" r="3.2"/><path d="M16 21h-6.5L5 26l8 1.5M27 32v6.5L22 43l-1.5-8M14 34c-2.5 0-5 2-6 7 5-1 7-3.5 7-6"/></svg></span>' +
      '<div class="svp-cta-head"><h2>' + esc(c.title) + "</h2><p>" + esc(c.highlight) + "</p></div>" +
      '<span class="svp-cta-line" aria-hidden="true"></span>' +
      '<p class="svp-cta-text">' + esc(c.text) + "</p>" +
      '<div class="svp-btns">' +
      (c.primary && c.primary.label ? '<a class="svp-btn-o" href="' + link(c.primary.href) + '">' + esc(c.primary.label) + " " + SVC_ARROW + "</a>" : "") +
      (c.secondary && c.secondary.label ? '<a class="svp-btn-w" href="' + link(c.secondary.href) + '">' + esc(c.secondary.label) + "</a>" : "") +
      "</div></div></div></section>";

    return '<div class="services-page">' + banner + grid + ctaHtml + "</div>";
  }

  /* ---------- Process page (from the 1024 px reference) ---------- */
  function processPage(pp) {
    pp = pp || {};
    var h = pp.hero || {}, stages = pp.stages || [], cl = pp.clear || {}, fq = pp.faq || {}, c = pp.cta || {};
    var tones = ["orange", "pink", "mauve", "blue", "coral", "rose", "brown"];
    function img(src, cls, alt, eager) {
      return src ? '<img class="' + cls + '" src="' + esc(image(src, 1400)) + '" alt="' + esc(alt || "") + '"' + (eager ? ' fetchpriority="high"' : ' loading="lazy"') + ' decoding="async">' : "";
    }

    var hero = '<section class="pp-hero">' + img(h.image, "pp-hero-img", "", true) +
      '<div class="pp-wrap pp-hero-in"><p class="pp-eyebrow">' + esc(h.eyebrow) + "</p>" +
      "<h1>" + rich(h.title) + "</h1>" +
      (h.subtitle ? '<p class="pp-sub">' + esc(h.subtitle) + "</p>" : "") +
      (h.text ? '<p class="pp-hero-text">' + esc(h.text) + "</p>" : "") + "</div></section>";

    function stage(s, i) {
      var tone = tones.indexOf(s.tone) !== -1 ? s.tone : "orange";
      var tag = s.href ? "a" : "div";
      return "<" + tag + ' class="pp-card t-' + tone + '"' + (s.href ? ' href="' + link(s.href) + '"' : "") + ">" +
        img(s.image, "pp-card-img", s.title) +
        '<div class="pp-card-body"><span class="pp-num">' + String(i + 1).padStart(2, "0") + ".</span>" +
        "<h2>" + esc(s.title) + "</h2><p>" + esc(s.text) + "</p></div>" +
        '<span class="pp-go" aria-hidden="true">' + SVC_ARROW + "</span></" + tag + ">";
    }
    // the orange path between the two rows, drawn on the 1024 px reference grid
    var dots1 = [148, 392, 635, 873], dots2 = [246, 517, 791];
    var path = '<svg class="pp-path" viewBox="0 0 1024 75" aria-hidden="true">' +
      '<path d="M148 5Q148 37 173 37H221Q246 37 246 70Q246 37 271 37H367Q392 37 392 5Q392 37 417 37H492Q517 37 517 70Q517 37 542 37H610Q635 37 635 5Q635 37 660 37H766Q791 37 791 70Q791 37 816 37H848Q873 37 873 5"/>' +
      dots1.map(function (x) { return '<circle cx="' + x + '" cy="5" r="5.5"/><circle class="pp-dot" cx="' + x + '" cy="5" r="2.2"/>'; }).join("") +
      dots2.map(function (x) { return '<circle cx="' + x + '" cy="70" r="5.5"/><circle class="pp-dot" cx="' + x + '" cy="70" r="2.2"/>'; }).join("") +
      "</svg>";
    var journey = '<section class="pp-journey"><div class="pp-wrap">' +
      '<div class="pp-row pp-row-1">' + stages.slice(0, 4).map(stage).join("") + "</div>" + path +
      '<div class="pp-row pp-row-2">' + stages.slice(4).map(function (s, i) { return stage(s, i + 4); }).join("") + "</div>" +
      "</div></section>";

    var clear = '<section class="pp-clear-sec"><div class="pp-wrap"><div class="pp-clear">' +
      '<div class="pp-clear-copy"><h2>' + rich(cl.title) + "</h2><p>" + esc(cl.text) + "</p></div>" +
      '<span class="pp-vline" aria-hidden="true"></span>' +
      '<ul class="pp-points">' + (cl.points || []).map(function (p, i) {
        return '<li class="pp-point p' + (i % 3 + 1) + '"><b>' + esc(p.title) + "</b><span>" + esc(p.text) + "</span></li>";
      }).join("") + "</ul></div></div></section>";

    var faq = '<section class="pp-faq-sec"><div class="pp-wrap pp-faq-in">' + img(fq.image, "pp-faq-img", "") +
      '<div class="pp-faq-copy"><p class="pp-eyebrow pp-eyebrow-l">' + esc(fq.eyebrow) + "</p><h2>" + rich(fq.title) + "</h2>" +
      '<div class="pp-faq-list">' + (fq.items || []).map(function (it, i) {
        return "<details" + (i === 0 ? " open" : "") + "><summary>" + esc(it.q) + "</summary><p>" + esc(it.a) + "</p></details>";
      }).join("") + "</div></div></div></section>";

    var cta = '<section class="pp-cta-sec"><div class="pp-wrap"><div class="pp-cta">' +
      '<span class="pp-plane" aria-hidden="true"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"><path d="M44 5 4 21l14 6 4 15 7-10 11 7Z"/><path d="m18 27 26-22-22 37"/></svg></span>' +
      "<h2>" + esc(c.title) + "</h2>" + '<span class="pp-cta-line" aria-hidden="true"></span>' +
      '<p class="pp-cta-text">' + esc(c.text) + "</p>" +
      (c.button && c.button.label ? '<a class="pp-cta-btn" href="' + link(c.button.href) + '">' + esc(c.button.label) + " " + SVC_ARROW + "</a>" : "") +
      "</div></div></section>";

    return '<div class="process-page">' + hero + journey + clear + faq + cta + "</div>";
  }

  /* ---------- Contact page (from the 1199 px reference) ---------- */
  var CT_ICONS = {
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 6 8.5 7 8.5-7"/>',
    phone: '<path d="M6.6 3.5 9.4 7a1.4 1.4 0 0 1-.1 1.8l-1.6 1.7a12 12 0 0 0 5.8 5.8l1.7-1.6a1.4 1.4 0 0 1 1.8-.1l3.5 2.8a1.4 1.4 0 0 1 .2 2l-1.6 1.9c-.6.7-1.6 1-2.5.7A18.6 18.6 0 0 1 3.1 6.6c-.3-.9 0-1.9.7-2.5l1.9-1.6a1.4 1.4 0 0 1 2 .2Z" fill="currentColor" stroke="none"/>',
    case: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8.5 7V5.5A1.5 1.5 0 0 1 10 4h4a1.5 1.5 0 0 1 1.5 1.5V7M3 12.5h18"/>',
    chat: '<path d="M4 5h16v11H9l-5 4Z"/><circle cx="8.5" cy="10.5" r=".6" fill="currentColor"/><circle cx="12" cy="10.5" r=".6" fill="currentColor"/><circle cx="15.5" cy="10.5" r=".6" fill="currentColor"/>'
  };
  function ctIcon(name) {
    return '<svg class="ct-fic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (CT_ICONS[name] || "") + "</svg>";
  }
  function lines(v) { return esc(v).replace(/\n/g, "<br> "); }

  // opts: { services: [titles], chosen, token, status }
  function contactPage(cp, opts) {
    cp = cp || {}; opts = opts || {};
    var h = cp.hero || {}, f = cp.form || {}, t = cp.touch || {};
    function img(src, cls, alt, eager) {
      return src ? '<img class="' + cls + '" src="' + esc(image(src, 1400)) + '" alt="' + esc(alt || "") + '"' + (eager ? ' fetchpriority="high"' : ' loading="lazy"') + ' decoding="async">' : "";
    }
    function field(type, name, label, icon, extra) {
      return '<label class="ct-field">' + ctIcon(icon) +
        '<input type="' + type + '" name="' + name + '" placeholder=" " required ' + extra + ">" +
        '<span class="ct-ph">' + esc(label) + " <i>*</i></span></label>";
    }

    var hero = '<div class="ct-hero">' + img(h.image, "ct-hero-img", "", true) +
      '<div class="ct-hero-copy"><p class="ct-eyebrow">' + esc(h.eyebrow) + "</p>" +
      "<h1>" + rich(h.title) + "</h1>" + '<p class="ct-hero-text">' + lines(h.text) + "</p>" +
      '<ul class="ct-hl">' + (h.highlights || []).map(function (x) {
        return "<li>" + img(x.icon, "ct-tile", "") + "<b>" + lines(x.title) + "</b></li>";
      }).join("") + "</ul></div></div>";

    var form = '<div class="ct-form-card"><h2>' + rich(f.title) + '</h2><p class="ct-form-sub">' + esc(f.text) + "</p>" +
      '<form class="contact-form ct-form" action="admin/public.php?action=enquiry" method="post">' +
      field("text", "name", f.name, "user", 'maxlength="100" autocomplete="name"') +
      field("email", "email", f.email, "mail", 'maxlength="150" autocomplete="email"') +
      field("tel", "phone", f.phone, "phone", 'maxlength="20" autocomplete="tel" pattern="[0-9+()\\-. ]{7,20}" inputmode="tel"').replace('class="ct-field"', 'class="ct-field ct-wide"') +
      '<label class="ct-field ct-area">' + ctIcon("chat") + '<textarea name="message" required maxlength="4000" placeholder=" "></textarea>' +
      '<span class="ct-ph">' + esc(f.message) + " <i>*</i><small>" + esc(f.messageHelp) + "</small></span></label>" +
      '<div class="hp" aria-hidden="true"><label>Leave this empty<input name="sc_hp" tabindex="-1" autocomplete="off"></label></div>' +
      '<input type="hidden" name="token" value="' + esc(opts.token || "") + '">' +
      '<div class="form-status ct-status" aria-live="polite">' + (opts.status || "") + "</div>" +
      '<button class="ct-submit" type="submit">' + esc(f.button) + ' <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h16M14 6l6 6-6 6"/></svg></button>' +
      "</form></div>";

    var features = '<div class="ct-features">' + (cp.features || []).map(function (x) {
      return '<div class="ct-glass ct-feature">' + img(x.icon, "ct-tile", "") + "<div><h3>" + esc(x.title) + "</h3><p>" + lines(x.text) + "</p></div></div>";
    }).join("") + "</div>";

    var touch = '<div class="ct-touch">' + img(t.image, "ct-touch-img", "") +
      '<div class="ct-touch-copy"><h2>' + esc(t.title) + '</h2><span class="ct-bar" aria-hidden="true"></span><p>' + lines(t.text) + "</p></div></div>";

    var details = '<div class="ct-details">' + (cp.details || []).map(function (x) {
      var val = x.href ? '<a href="' + link(x.href) + '">' + lines(x.text) + "</a>" : lines(x.text);
      return '<div class="ct-glass ct-detail">' + img(x.icon, "ct-tile", "") + "<div><h3>" + esc(x.title) + "</h3><p>" + val + "</p></div></div>";
    }).join("") + "</div>";

    return '<div class="contact-page" style="--ct-ribbon:' + cssUrl(cp.ribbon) + '"><div class="ct-canvas">' +
      hero + form + features + touch + details + "</div></div>";
  }

  /* ---------- Service landing page (Website Development, from the 1024 px reference) ----------
     Used when a service has its own "page" data; other services keep the shared detail layout. */
  var WD_ICONS = {
    cart: '<path class="o" d="M5 9h5.5l5 20.5h20.5l4.5-14H12.5"/><circle class="o" cx="18.5" cy="36.5" r="3"/><circle class="o" cx="33" cy="36.5" r="3"/>',
    business: '<path class="p" d="M5 41h38M9 41V22h11M20 41V10l12 4v27M32 22h8v19"/><path class="p d" d="M24.5 17.5h.1M28 18.5h.1M24.5 23h.1M28 23h.1M24.5 28.5h.1M28 28.5h.1M24.5 34h.1M28 34h.1"/>',
    corporate: '<path class="p" d="M5 41h38M8 41V24h9M17 41V12l7-5 7 5v29M31 24h9v17"/><path class="p d" d="M21 16h.1M24 16h.1M27 16h.1M21 21h.1M24 21h.1M27 21h.1M21 26h.1M24 26h.1M27 26h.1M21 31h.1M24 31h.1M27 31h.1M21 36h.1M27 36h.1M11.5 29h.1M11.5 34h.1M35.5 29h.1M35.5 34h.1"/>',
    education: '<path class="p" d="M3 18 24 9l21 9-21 9Z"/><path class="p" d="M11.5 22.5V32c0 2.5 5.5 5.5 12.5 5.5S36.5 34.5 36.5 32v-9.5"/><path class="p" d="M24 18h.1"/><path class="o" d="M42 19.5v10"/>',
    blog: '<path class="o" d="M33 23v15a3 3 0 0 1-3 3H10a3 3 0 0 1-3-3V10a3 3 0 0 1 3-3h20a3 3 0 0 1 3 3v2M12.5 15h14M12.5 21h11M12.5 27h7"/><path class="o" d="m26 33 1-6L41 13l5 5-14 14Z M38.5 15.5l5 5"/>',
    portfolio: '<rect class="p" x="6" y="8" width="36" height="32" rx="3"/><path class="p" d="m6 33 11-11 9 9 6-6 10 10"/><circle class="o" cx="16" cy="16" r="3.2"/>',
    rocket: '<path class="o" d="M41 7c-8 0-15 4-20 11l-4 6 7 7 6-4c7-5 11-12 11-20Z"/><circle class="o" cx="31.5" cy="16.5" r="3"/><path class="o" d="M17 24H10l-4 5 8 2M24 31v7l-5 4-2-8M14 34c-3 0-5 2-6 7 5-1 7-3 7-6"/>',
    gear: '<circle class="o" cx="24" cy="24" r="6"/><path class="o" d="M37.6 18.9L42.5 19.9L42.5 28.1L37.6 29.1L37.2 30.0L40.0 34.2L34.2 40.0L30.0 37.2L29.1 37.6L28.1 42.5L19.9 42.5L18.9 37.6L18.0 37.2L13.8 40.0L8.0 34.2L10.8 30.0L10.4 29.1L5.5 28.1L5.5 19.9L10.4 18.9L10.8 18.0L8.0 13.8L13.8 8.0L18.0 10.8L18.9 10.4L19.9 5.5L28.1 5.5L29.1 10.4L30.0 10.8L34.2 8.0L40.0 13.8L37.2 18.0Z"/>'
  };

  /* Icons for the category cards on the other service pages (drawn in code, 48 x 48).
     Line icons: class "o" = orange line, "p" = purple line. Others carry their own colours.
     An entry can be { vb: "viewBox", w: width ratio, d: "svg" } for wide icons. */
  var CV_ICONS = {
    briefcase: '<rect class="o" x="6" y="15" width="36" height="24" rx="3"/><path class="o" d="M18 15v-3.5a2.5 2.5 0 0 1 2.5-2.5h7a2.5 2.5 0 0 1 2.5 2.5V15M6 25.5h36"/><rect class="o" x="21" y="22.5" width="6" height="5.5" rx="1"/>',
    cart: WD_ICONS.cart,
    calendar: '<rect class="o" x="7" y="10" width="34" height="31" rx="3.5"/><path class="o" d="M7 18.5h34M15.5 6v8M32.5 6v8M17.5 29l5 5 8.5-8.5"/>',
    education: '<path class="p" d="M3 18 24 9l21 9-21 9Z" fill="#a98ae6" fill-opacity=".55"/><path class="p" d="M11.5 22.5V32c0 2.5 5.5 5.5 12.5 5.5S36.5 34.5 36.5 32v-9.5"/><path class="o" d="M42 19.5v10"/><circle cx="42" cy="31" r="2" fill="#ff5a0c"/>',
    user: '<circle class="o" cx="24" cy="15.5" r="7.5"/><path class="o" d="M9.5 41c0-8 6.5-13 14.5-13s14.5 5 14.5 13Z"/>',
    users: '<circle class="o" cx="24" cy="15" r="6"/><path class="o" d="M13.5 39c0-6.5 4.7-11 10.5-11s10.5 4.5 10.5 11"/><circle class="o" cx="11.5" cy="18.5" r="4.5"/><path class="o" d="M3.5 36c0-5.3 3.5-9 8-9"/><circle class="o" cx="36.5" cy="18.5" r="4.5"/><path class="o" d="M44.5 36c0-5.3-3.5-9-8-9"/>',
    layers: '<path class="o" d="M24 7 5 16l19 9 19-9Z"/><path class="o" d="m5 24.5 19 9 19-9M5 32.5l19 9 19-9"/>',
    monitor: '<rect class="o" x="5" y="8" width="38" height="25" rx="2.5"/><path class="o" d="M24 33v6M15.5 40h17"/>',
    phone: '<rect class="o" x="14" y="5" width="20" height="38" rx="3.5"/><path class="o" d="M21 10h6M22.5 37.5h3"/>',
    grid: '<rect class="o" x="7" y="7" width="14.5" height="14.5" rx="2.5"/><rect class="o" x="26.5" y="7" width="14.5" height="14.5" rx="2.5"/><rect class="o" x="7" y="26.5" width="14.5" height="14.5" rx="2.5"/><rect class="o" x="26.5" y="26.5" width="14.5" height="14.5" rx="2.5"/>',
    browser: '<rect class="o" x="5" y="8" width="38" height="32" rx="2.5"/><path class="o" d="M5 15.5h38M10 11.8h.1M14 11.8h.1M11.5 23h22M11.5 28.5h10M11.5 34h15"/>',
    browserPen: '<path class="o" d="M33 34v4a2.5 2.5 0 0 1-2.5 2.5h-23A2.5 2.5 0 0 1 5 38V10.5A2.5 2.5 0 0 1 7.5 8h23a2.5 2.5 0 0 1 2.5 2.5v4M5 15.5h28M10 11.8h.1M14 11.8h.1M11 23h12M11 28.5h8"/><path class="o" d="m25 37 1.5-6.5L41 16l5 5-14.5 14.5Z"/>',
    search: '<circle class="o" cx="20.5" cy="20.5" r="12.5"/><path class="o" d="m30 30 12 12"/>',
    docSearch: '<path class="o" d="M38 22V10.5A2.5 2.5 0 0 0 35.5 8h-28A2.5 2.5 0 0 0 5 10.5v23A2.5 2.5 0 0 0 7.5 36H23M11 15.5h16M11 21.5h10M11 27.5h7"/><circle class="o" cx="33" cy="32" r="6.5"/><path class="o" d="m37.8 36.8 5.2 5.2"/>',
    gear: WD_ICONS.gear,
    docPen: WD_ICONS.blog,
    link: '<path class="o" d="M21.5 26.5a8 8 0 0 0 11.3 0l6.5-6.5a8 8 0 0 0-11.3-11.3l-2.6 2.6"/><path class="o" d="M26.5 21.5a8 8 0 0 0-11.3 0l-6.5 6.5a8 8 0 0 0 11.3 11.3l2.6-2.6"/>',
    pin: '<path class="o" d="M24 43s14-13 14-23.5a14 14 0 0 0-28 0C10 30 24 43 24 43Z"/><circle class="o" cx="24" cy="19.5" r="4.5"/>',
    growth: '<g fill="#ff5a0c"><rect x="6" y="31" width="7.5" height="11" rx="1"/><rect x="17.5" y="25" width="7.5" height="17" rx="1"/><rect x="29" y="19" width="7.5" height="23" rx="1"/></g><path class="o" d="m6 24 10-8 7 5 16-14M32 7h7v7"/>',
    target: '<circle class="o" cx="22" cy="26" r="16"/><circle class="o" cx="22" cy="26" r="9.5"/><circle cx="22" cy="26" r="3.5" fill="#ff5a0c"/><path class="o" d="M22 26 40 8M34 7.5h6.5V14"/>',
    /* Google Ads: filled colour icons */
    gSearch: '<circle cx="20.5" cy="20.5" r="11.5" stroke="#7a4fd8" stroke-width="4.5"/><path d="m29.5 29.5 11 11" stroke="#7a4fd8" stroke-width="5.5"/>',
    gImage: '<rect x="5" y="9" width="38" height="30" rx="3.5" fill="#8657e0"/><rect x="9" y="13" width="30" height="22" rx="1.5" fill="#c9b5f5"/><path d="m9 35 10-11 7 7 4.5-4.5L39 35Z" fill="#8657e0"/><circle cx="17" cy="19.5" r="3" fill="#8657e0"/><circle cx="31" cy="19.5" r="3" fill="#8657e0"/>',
    youtube: '<rect x="4" y="10" width="40" height="28" rx="6" fill="#e62117"/><path d="M20 17.5v13l11.5-6.5Z" fill="#fff"/>',
    gCart: '<path d="M4 8h6l5 22h21.5L41 14H11.5" stroke="#ff5a0c" stroke-width="3.2"/><path d="M15.5 19.5h22M17 25h18M22 14.5v15M28 14.5v15M34 14.5v15" stroke="#ff5a0c" stroke-width="2"/><circle cx="18" cy="37" r="3.2" fill="#e8331c"/><circle cx="33" cy="37" r="3.2" fill="#e8331c"/>',
    gLayers: '<path d="M24 31.5 5 23.5l-1 1L24 34l20-9.5-1-1Z" fill="#7a4fd8"/><path d="m24 40-19-8-1 1L24 42.5 44 33l-1-1Z" fill="#6a3fc8"/><path d="M24 6 4 15.5 24 25l20-9.5Z" fill="#8f66e6"/><path d="M24 26.5 5.5 18 4 19.5 24 29l20-9.5L42.5 18Z" fill="#7a4fd8"/>',
    gPhone: '<rect x="13" y="4" width="22" height="40" rx="4.5" fill="#6a3fc8"/><rect x="16.5" y="9.5" width="15" height="26" rx="1.5" fill="#c4b0f6"/><circle cx="24" cy="39.5" r="1.8" fill="#fff"/>',
    /* small process-step icons */
    chat: '<path class="o" d="M24 8c10.5 0 19 6.7 19 15s-8.5 15-19 15c-2.6 0-5-.4-7.3-1.1L8 41l2.2-8C7 30.3 5 26.8 5 23 5 14.7 13.5 8 24 8Z"/><path class="o" d="M16.5 23h.1M24 23h.1M31.5 23h.1"/>',
    penTool: '<path class="o" d="M24 7 13 25l11 16 11-16Z"/><circle class="o" cx="24" cy="25" r="3"/><path class="o" d="M24 7v15M5 13h8M35 13h8"/><circle class="o" cx="5" cy="13" r="2"/><circle class="o" cx="43" cy="13" r="2"/>',
    play: '<rect class="o" x="5" y="9" width="38" height="30" rx="3.5"/><path class="o" d="M20 17.5v13l10.5-6.5Z"/>',
    download: '<path class="o" d="M24 6v24M14 21l10 10 10-10M7 33v7h34v-7"/>',
    doc: '<path class="o" d="M28 5H12a3 3 0 0 0-3 3v32a3 3 0 0 0 3 3h24a3 3 0 0 0 3-3V16Z"/><path class="o" d="M28 5v11h11M16 24h16M16 30h16M16 36h10"/>',
    code: '<path class="o" d="M15 14 5 24l10 10M33 14l10 10-10 10M28 9l-8 30"/>',
    bars: '<path class="o" d="M7 42h34"/><rect class="o" x="9" y="30" width="6" height="9" rx="1"/><rect class="o" x="21" y="21" width="6" height="18" rx="1"/><rect class="o" x="33" y="9" width="6" height="30" rx="1"/>',
    refresh: '<path class="o" d="M40 21a16 16 0 0 0-29-7M8 27a16 16 0 0 0 29 7"/><path class="o" d="M11 5v9h9M37 43v-9h-9"/>',
    /* social platforms */
    instagram: '<defs><radialGradient id="cvIg" cx="30%" cy="107%" r="150%"><stop offset="0" stop-color="#fdf497"/><stop offset=".08" stop-color="#fdf497"/><stop offset=".45" stop-color="#fd5949"/><stop offset=".6" stop-color="#d6249f"/><stop offset=".9" stop-color="#285aeb"/></radialGradient></defs><rect x="4" y="4" width="40" height="40" rx="11" fill="url(#cvIg)"/><rect x="12" y="12" width="24" height="24" rx="7.5" stroke="#fff" stroke-width="3"/><circle cx="24" cy="24" r="5.8" stroke="#fff" stroke-width="3"/><circle cx="31.8" cy="16.2" r="1.9" fill="#fff"/>',
    facebook: '<circle cx="24" cy="24" r="20" fill="#1877f2"/><path d="M26.6 44V30.2h4.7l.8-5.6h-5.5v-3.5c0-1.6.6-2.8 2.9-2.8h2.8v-5c-.5-.1-2.3-.3-4.3-.3-4.4 0-7.2 2.6-7.2 7.5v4.1h-4.7v5.6h4.7V44Z" fill="#fff"/>',
    linkedin: '<rect x="4" y="4" width="40" height="40" rx="5" fill="#0a66c2"/><rect x="11" y="19.5" width="5.6" height="17" fill="#fff"/><circle cx="13.8" cy="13.4" r="3.2" fill="#fff"/><path d="M21 19.5h5.4V22c.8-1.5 2.8-2.9 5.7-2.9 5.6 0 6.6 3.6 6.6 8.3v9.1h-5.6v-8c0-1.9 0-4.4-2.7-4.4s-3.1 2.1-3.1 4.3v8.1H21Z" fill="#fff"/>',
    socialMore: { vb: "0 0 112 36", w: 3.1, d:
      '<circle cx="16" cy="18" r="16" fill="#111"/><path d="m9.5 10 13 16M22.5 10l-13 16" stroke="#fff" stroke-width="2.4"/>' +
      '<circle cx="56" cy="18" r="16" fill="#e60023"/><path d="M53.5 31.5 56.4 19M55.3 23.5c4.5 1.3 8.7-1.7 8.7-6.6 0-4.2-3.4-7.4-8-7.4-5.2 0-8.4 3.5-8.4 7.2 0 1.8.7 3.4 2 4" stroke="#fff" stroke-width="2.6"/>' +
      '<rect x="80" y="2" width="32" height="32" rx="7" fill="#fffc00"/><path d="M96 8.5c-3.6 0-6 2.6-6 6.3v3l-2.2.3c-.6.2-.4 1 .2 1.2l1.8.6c-.5 1.8-2.1 3.5-4 4.2-.5.2-.4.9.1 1.1 1.2.4 2.4.5 2.8 1 .3.6.1 1.5.8 1.6 1-.1 2.2-.6 3.6 0 1.2.6 1.9 1.6 2.9 1.6s1.7-1 2.9-1.6c1.4-.6 2.6-.1 3.6 0 .7-.1.5-1 .8-1.6.4-.5 1.6-.6 2.8-1 .5-.2.6-.9.1-1.1-1.9-.7-3.5-2.4-4-4.2l1.8-.6c.6-.2.8-1 .2-1.2l-2.2-.3v-3c0-3.7-2.4-6.3-6-6.3Z" fill="#fff" stroke="#222" stroke-width="1.2"/>' }
  };
  function cvIcon(name) {
    var ic = CV_ICONS[name];
    if (!ic) return "";
    if (typeof ic === "string") ic = { d: ic };
    return '<svg class="cv-tile-ic" viewBox="' + (ic.vb || "0 0 48 48") + '" style="--iw:' + (ic.w || 1) + '" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ic.d + "</svg>";
  }
  /* Coded cards behind a group's labels (instead of a picture), so nothing on the strip is an image.
     T = { icons: [...] (or n), mx, my: outer margin, g: gap, r: corner radius, iy: icon top, is: icon size, cls, shelf } */
  function cvTiles(T, W, H) {
    var n = T.n || (T.icons || []).length, mx = T.mx || 0, my = T.my || 0, g = T.g || 0, th = T.h || (H - 2 * my);
    var w = (W - 2 * mx - (n - 1) * g) / n, out = "";
    for (var i = 0; i < n; i++) {
      out += '<span class="cv-tile' + (T.cls ? " " + String(T.cls).replace(/[^a-z0-9 _-]/gi, "") : "") + '" style="--x:' + cvNum(mx + i * (w + g)) + ";--y:" + cvNum(my) +
        ";--w:" + cvNum(w) + ";--h:" + cvNum(th) + ";--r:" + cvNum(T.r || 12) + ";--iy:" + cvNum(T.iy || 10) + ";--is:" + cvNum(T.is || 32) + '">' +
        cvIcon((T.icons || [])[i]) + "</span>";
    }
    if (T.shelf) out += '<span class="cv-shelf" style="--x:' + cvNum(mx) + ";--y:" + cvNum(T.shelf[0]) + ";--w:" + cvNum(W - 2 * mx) + ";--h:" + cvNum(T.shelf[1]) + '"></span>';
    return out;
  }
  /* Process strip drawn in code: cards split at the arrows, an orange "01" badge on each, arrows between,
     optional small icon at the top-left of each card.
     P = { arrows: [x of each arrow centre], m: outer margin, my/mb: top/bottom margin, g: gap, r: radius,
           badge: [w, h, top], arrow: [w, h, top], icons: [...], ix/iy: icon left/top, is: icon size } */
  var CV_ARROW = '<svg class="cv-pa" viewBox="0 0 16 12" aria-hidden="true"><path d="M1.5 6h12M9 1.5 13.5 6 9 10.5"/></svg>';
  function cvProc(P, W, H) {
    var cuts = P.arrows || [], n = cuts.length + 1, m = P.m || 0, g = P.g || 0, top = P.my || 0, h = H - top - (P.mb || 0);
    var b = P.badge || [26, 15, 10], a = P.arrow || [14, 10, 32], out = "";
    for (var i = 0; i < n; i++) {
      var x0 = i === 0 ? m : cuts[i - 1] + g / 2, x1 = i === n - 1 ? W - m : cuts[i] - g / 2, w = x1 - x0;
      out += '<span class="cv-tile cv-ptile" style="--x:' + cvNum(x0) + ";--y:" + cvNum(top) + ";--w:" + cvNum(w) + ";--h:" + cvNum(h) + ";--r:" + cvNum(P.r || 14) + ";--iy:" + cvNum(P.iy || 12) + ";--is:" + cvNum(P.is || 18) + ";--ix:" + cvNum(P.ix || 12) + '">' +
        cvIcon((P.icons || [])[i]) + "</span>" +
        '<span class="cv-pnum" style="--x:' + cvNum(x0 + w / 2 - b[0] / 2) + ";--y:" + cvNum(b[2]) + ";--w:" + cvNum(b[0]) + ";--h:" + cvNum(b[1]) + '">' + (i < 9 ? "0" : "") + (i + 1) + "</span>";
      if (i < n - 1) out += '<span class="cv-parr" style="--x:' + cvNum(cuts[i] - a[0] / 2) + ";--y:" + cvNum(a[2]) + ";--w:" + cvNum(a[0]) + ";--h:" + cvNum(a[1]) + '">' + CV_ARROW + "</span>";
    }
    return out;
  }

  /* ---------- Service banner: one design for every service page ----------
     Picture 32:9 (make it 3072 x 864), text on the left 45%, straight bottom edge.
     h = { eyebrow, title (*word* = orange), tagline [optional], text, primary (the Get Started button), image, imageAlt } */
  function serviceHero(h) {
    h = h || {};
    var tc = h.textColor === "light" ? " on-dark" : h.textColor === "dark" ? " on-light" : "";
    return '<section class="svh' + tc + '">' +
      (h.image ? '<img class="svh-img" src="' + esc(image(h.image, 2400)) + '" alt="' + esc(h.imageAlt || h.alt || "") + '" fetchpriority="high" decoding="async">' : "") +
      '<div class="svh-in">' +
      (h.eyebrow ? '<p class="svh-eyebrow">' + esc(h.eyebrow) + "</p>" : "") +
      "<h1>" + rich(h.title) + "</h1>" +
      (h.tagline && h.tagline.length ? '<p class="svh-tagline">' + h.tagline.map(function (t) { return "<span>" + esc(t) + "</span>"; }).join('<i aria-hidden="true">·</i>') + "</p>" : "") +
      (h.text ? '<p class="svh-text">' + esc(h.text) + "</p>" : "") +
      '<div class="svh-btns">' +
      (function (b) { return '<a class="svh-btn" href="' + link(b.href || "contact") + '">' + esc(b.label || "Get Started") + " " + SVC_ARROW + "</a>"; })(h.primary || {}) +
      "</div></div></section>";
  }

  function serviceLanding(service, p) {
    var h = p.hero || {}, it = p.intro || {}, ty = p.types || {}, br = p.brand || {}, rs = p.responsive || {},
      ft = p.features || {}, ux = p.ux || {}, pr = p.process || {}, au = p.audience || {}, co = p.cost || {},
      c = p.cta || {}, fq = p.faq || {};
    function img(src, cls, alt, eager) {
      return src ? '<img class="' + cls + '" src="' + esc(image(src, 2000)) + '" alt="' + esc(alt || "") + '"' + (eager ? ' fetchpriority="high"' : ' loading="lazy"') + ' decoding="async">' : "";
    }
    function lined(title, cls) {
      return '<h2 class="wd-lined ' + (cls || "") + '"><span class="wd-line l" aria-hidden="true"></span><span>' + rich(title) + '</span><span class="wd-line r" aria-hidden="true"></span></h2>';
    }

    var hero = serviceHero(h);

    var intro = '<section class="wd-intro"><div class="wd-wrap wd-intro-in"><div class="wd-intro-copy"><h2>' + rich(it.title) + "</h2>" +
      (it.paragraphs || []).map(function (t) { return "<p>" + esc(t) + "</p>"; }).join('<span class="wd-dash" aria-hidden="true"></span>') + "</div>" +
      '<div class="wd-intro-pic">' + img(it.image, "wd-intro-img", it.imageAlt) + "</div></div></section>";

    var types = '<section class="wd-types"><div class="wd-wrap">' + lined(ty.title) + '<ul class="wd-type-grid">' +
      (ty.items || []).map(function (t) {
        return '<li class="wd-type"><svg viewBox="0 0 48 48" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (WD_ICONS[t.icon] || WD_ICONS.gear) + "</svg><b>" + rich(t.title) + "</b></li>";
      }).join("") + "</ul></div></section>";

    var brand = '<section class="wd-brand">' + img(br.image, "wd-brand-img", br.imageAlt) +
      '<div class="wd-wrap wd-brand-in"><div class="wd-brand-copy wd-bar"><h2>' + rich(br.title) + "</h2><p>" + esc(br.text) + "</p></div></div></section>";

    var items = ft.items || [], half = Math.ceil(items.length / 2);
    function checks(list) {
      return "<ul>" + list.map(function (t) { return '<li><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m2.5 8.5 3.5 3.5 7.5-8"/></svg>' + esc(t) + "</li>"; }).join("") + "</ul>";
    }
    var row1 = '<div class="wd-wrap wd-row1"><div class="wd-resp"><div class="wd-resp-copy wd-bar"><h2>' + rich(rs.title) + "</h2><p>" + esc(rs.text) + "</p></div>" +
      img(rs.image, "wd-resp-img", rs.imageAlt) + "</div>" +
      '<div class="wd-feat wd-card"><h2>' + rich(ft.title) + '</h2><div class="wd-feat-cols">' + checks(items.slice(0, half)) + '<span class="wd-vline" aria-hidden="true"></span>' + checks(items.slice(half)) + "</div></div></div>";

    var ticks = "";
    for (var k = 1; k < 8; k++) {
      var a = Math.PI - k * Math.PI / 8, x1 = 65 + 43.5 * Math.cos(a), y1 = 66 - 43.5 * Math.sin(a), x2 = 65 + 56.5 * Math.cos(a), y2 = 66 - 56.5 * Math.sin(a);
      ticks += '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '"/>';
    }
    var gauge = '<div class="wd-gauge"><svg viewBox="0 0 130 72" aria-hidden="true"><defs><linearGradient id="wdG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9a5cf0"/><stop offset=".38" stop-color="#ee4f9a"/><stop offset=".7" stop-color="#ff7a2e"/><stop offset="1" stop-color="#ff9a12"/></linearGradient></defs>' +
      '<path class="wd-g-arc" d="M15 66a50 50 0 0 1 100 0"/><g class="wd-g-ticks">' + ticks + "</g>" +
      '<path class="wd-g-needle" d="M80 52 92 34"/></svg><b>' + esc(ux.score) + "</b><span>" + esc(ux.scoreLabel) + "</span></div>";
    var steps = pr.steps || [];
    var row2 = '<div class="wd-wrap wd-row2"><div class="wd-ux wd-card"><div class="wd-ux-copy wd-bar"><h2>' + rich(ux.title) + "</h2><p>" + esc(ux.text) + "</p></div>" + gauge + "</div>" +
      '<div class="wd-process">' + lined(pr.title, "sm") + '<ol class="wd-steps">' + steps.map(function (s, i) {
        return '<li class="wd-step"><span class="wd-num">' + String(i + 1).padStart(2, "0") + "</span><b>" + rich(s) + "</b></li>" +
          (i < steps.length - 1 ? '<li class="wd-arrow" aria-hidden="true">' + SVC_ARROW + "</li>" : "");
      }).join("") + "</ol></div></div>";

    function infoCard(d, cls) {
      return '<div class="wd-info wd-card ' + cls + '"><span class="wd-info-ic">' + (d.icon ? '<img src="' + esc(image(d.icon, 300)) + '" alt="" loading="lazy">' : "") + "</span>" +
        '<div class="wd-info-copy"><h2>' + rich(d.title) + "</h2><p>" + esc(d.text) + "</p></div></div>";
    }
    var row3 = '<div class="wd-wrap wd-row3">' + infoCard(au, "aud") + infoCard(co, "cost") + "</div>";

    var cta = '<div class="wd-wrap"><div class="wd-cta"><h2>' + esc(c.title) + "<b>" + esc(c.highlight) + '</b></h2><span class="wd-cta-line" aria-hidden="true"></span>' +
      '<p>' + esc(c.text) + "</p>" +
      (c.button && c.button.label ? '<a class="wd-cta-btn" href="' + link(c.button.href) + '">' + esc(c.button.label) + " " + SVC_ARROW + "</a>" : "") + "</div></div>";

    var qs = fq.items || [], qh = Math.ceil(qs.length / 2);
    function faqCol(list) {
      return '<div class="wd-faq-col">' + list.map(function (q) {
        return '<details class="wd-q"><summary>' + esc(q.q) + '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3.5 6 4.5 4.5L12.5 6"/></svg></summary><p>' + esc(q.a) + "</p></details>";
      }).join("") + "</div>";
    }
    var faq = '<section class="wd-faq"><span class="wd-wave l" aria-hidden="true"></span><span class="wd-wave r" aria-hidden="true"></span><div class="wd-wrap">' + lined(fq.title, "sm") +
      '<div class="wd-faq-grid">' + faqCol(qs.slice(0, qh)) + faqCol(qs.slice(qh)) + "</div></div></section>";

    return '<div class="wd-page">' + hero + intro + types + brand +
      '<section class="wd-body">' + row1 + row2 + row3 + cta + "</section>" + faq + "</div>";
  }

  /* ---------- Service canvas page (one design per service, from its 1024 px reference) ----------
     Every item is placed at its reference position: box = [x, y, w, h] in reference px, measured
     from the top of the reference image. Pictures are cut from the reference (text removed); all
     text is real HTML. Below 981px the items simply stack in their listed order.
     Item types: img, card (picture + kids), txt, list, btn, rect, arrow. */
  var CV_FAM = { L: "fL", O: "fO", P: "fP" };
  function cvNum(v) { v = Number(v); return isFinite(v) ? Math.round(v * 100) / 100 : 0; }
  // a space before each line break, so words stay apart where phones hide the breaks
  function cvLines(text) { return String(text == null ? "" : text).replace(/([^-])\n/g, "$1 \n"); }
  function cvColor(c) { return /^[#a-z0-9(),.%\s-]+$/i.test(String(c || "")) ? String(c) : ""; }
  function cvBox(box, ox, oy) {
    box = box || [];
    var s = "--x:" + cvNum(box[0] - ox) + ";--y:" + cvNum(box[1] - oy) + ";--w:" + cvNum(box[2]) + ";";
    if (box[3]) s += "--h:" + cvNum(box[3]) + ";";
    return s;
  }
  function cvFont(f) {
    f = f || [];
    return "--fs:" + cvNum(f[0] || 12) + ";--fw:" + cvNum(f[1] || 400) + ";--lh:" + cvNum(f[2] || (f[0] || 12) * 1.2) + ";" +
      (f[4] != null ? "--ls:" + cvNum(f[4]) + "em;" : "");
  }
  function cvItem(it, ox, oy) {
    var t = it.t, box = it.box || [], cls = "cv-i" + (box[3] ? " hh" : "") + (it.m === 0 ? " nm" : "") + (it.cls ? " " + String(it.cls).replace(/[^a-z0-9 _-]/gi, "") : "");
    var style = cvBox(box, ox, oy), col = cvColor(it.c);
    if (col) style += "color:" + col + ";";
    if (it.r != null) style += "--r:" + cvNum(it.r) + ";";
    if (it.v) Object.keys(it.v).forEach(function (k) { if (/^[a-z]{1,4}$/.test(k)) style += "--" + k + ":" + cvNum(it.v[k]) + ";"; }); // extra size values for CSS (e.g. checklist panel)
    if (t === "img") {
      return '<img class="' + cls + ' cv-img" style="' + style + '" src="' + esc(image(it.src, 1600)) + '" alt="' + esc(it.alt || "") + '" loading="lazy" decoding="async">';
    }
    if (t === "card") {
      return '<div class="' + cls + ' cv-card" style="' + style + '">' +
        (it.src ? '<img class="cv-card-img" src="' + esc(image(it.src, 1600)) + '" alt="' + esc(it.alt || "") + '" loading="lazy" decoding="async">' : "") +
        '<div class="cv-kids">' + (it.kids || []).map(function (k) { return cvItem(k, box[0], box[1]); }).join("") + "</div></div>";
    }
    if (t === "grp") {
      return '<div class="cv-scroll"><div class="' + cls + ' cv-grp" style="' + style + '">' +
        (it.tiles ? cvTiles(it.tiles, box[2], box[3]) : it.proc ? cvProc(it.proc, box[2], box[3]) :
          it.src ? '<img class="cv-card-img" src="' + esc(image(it.src, 2000)) + '" alt="' + esc(it.alt || "") + '" loading="lazy" decoding="async">' : "") +
        (it.kids || []).map(function (k) { return cvItem(k, box[0], box[1]); }).join("") + "</div></div>";
    }
    if (t === "txt") {
      var tag = /^(h1|h2|h3|p|span)$/.test(it.tag) ? it.tag : "p";
      var f = it.f || [];
      cls += " cv-t " + (CV_FAM[f[3]] || (tag === "p" || tag === "span" ? "fL" : "fO")) + (tag === "p" || tag === "span" ? " tp" : " th") +
        (it.al === "c" ? " ac" : it.al === "r" ? " ar" : "") + (it.lines ? " ln" : "") + (it.up ? " up" : "");
      if (it.lines) style += "--lw:" + cvNum(it.lines[0]) + ";--lg:" + cvNum(it.lines[1] || 12) + ";";
      if (it.em) style += "--em:" + cvColor(it.em) + ";";
      return "<" + tag + ' class="' + cls + '" style="' + style + cvFont(f) + '"' + (it.lines && it.lines[2] ? ' data-tw="' + cvNum(it.lines[2]) + '"' : "") + ">" + (it.lines ? "<span>" + rich(cvLines(it.text)) + "</span>" : (it.bold ? "<b>" + esc(it.bold) + "</b> " : "") + rich(cvLines(it.text))) + "</" + tag + ">";
    }
    if (t === "list") {
      var lf = it.f || [];
      style += cvFont(lf) + "--row:" + cvNum(it.row || 16) + ";--ck:" + cvNum(it.ck || 12) + ";--cg:" + cvNum(it.cg || 8) + ";";
      return '<ul class="' + cls + ' cv-t cv-list tp ' + (CV_FAM[lf[3]] || "fL") + (it.check === false ? " nock" : "") + '" style="' + style + '">' + (it.items || []).map(function (x) {
        return "<li>" + (it.check === false ? "" : '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m2.5 8.5 3.5 3.5 7.5-8"/></svg>') + "<span>" + rich(x) + "</span></li>";
      }).join("") + "</ul>";
    }
    if (t === "btn") {
      var kind = /^(o|line|plum|cream)$/.test(it.kind) ? it.kind : "o";
      return '<a class="' + cls + " cv-btn k-" + kind + " " + (CV_FAM[(it.f || [])[3]] || "fO") + '" style="' + style + cvFont(it.f || [12, 600]) + '" href="' + link(it.href) + '">' + esc(it.label) + (it.arrow === false ? "" : " " + SVC_ARROW) + "</a>";
    }
    if (t === "rect") {
      var bg = cvColor(it.bg) || "#ff5f0f";
      return '<span class="' + cls + ' cv-rect" style="' + style + "background:" + bg + ';" aria-hidden="true"></span>';
    }
    if (t === "arrow") {
      return '<span class="' + cls + ' cv-arrow" style="' + style + '" aria-hidden="true">' + SVC_ARROW + "</span>";
    }
    return "";
  }

  function serviceCanvas(service, p) {
    var h = p.hero || {}, b = p.body || {}, fq = p.faq || {};
    var hy = h.y || [44, 330], by = b.y || [hy[1], hy[1]];
    var hero = serviceHero(h);

    var body = '<section class="cv-body"><div class="cv-wrap" style="--H:' + cvNum(by[1] - by[0]) + '">' +
      (b.items || []).map(function (it) { return cvItem(it, 0, by[0]); }).join("") + "</div></section>";

    var qs = fq.items || [], split = fq.split || Math.ceil(qs.length / 2), cols = fq.cols || [[60, 430], [534, 430]];
    var fy = fq.y || [by[1], by[1] + 200], rowsY = fq.rowsY || fy[0] + 40;
    function faqCol(list, c, prev) {
      var ml = prev ? c[0] - prev[0] - prev[1] : c[0];
      return '<div class="cv-faq-col" style="--ml:' + cvNum(ml) + ';--w:' + cvNum(c[1]) + '">' + list.map(function (q) {
        return '<details class="cv-q"><summary>' + esc(q.q) + '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3.5 6 4.5 4.5L12.5 6"/></svg></summary><p>' + esc(q.a) + '</p></details>';
      }).join('') + '</div>';
    }
    var faq = qs.length ? '<section class="cv-faq"><div class="cv-faq-in" style="--pt:' + cvNum(rowsY - fy[0]) + ';--pb:' + cvNum(fq.bottom || 24) +
      ';--rh:' + cvNum(fq.rowH || 22) + ';--rg:' + cvNum(fq.rowGap || 3) + ';' + cvFont(fq.f || [11.5, 600, 13, 'O']) + '">' +
      (fq.title ? cvItem(fq.title, 0, fy[0]) : '') +
      '<div class="cv-faq-grid">' + faqCol(qs.slice(0, split), cols[0]) + faqCol(qs.slice(split), cols[1], cols[0]) + '</div></div>' +
      (fq.waves !== false ? '<span class="wd-wave l" aria-hidden="true"></span><span class="wd-wave r" aria-hidden="true"></span>' : '') + '</section>' : '';

    return '<div class="cv-page' + (p.theme ? " th-" + String(p.theme).replace(/[^a-z0-9-]/gi, "") : "") + '">' + hero + body + faq + "</div>";
  }

  /* ---------- "Other services" slider at the end of every service page ----------
     Cards = the Services page list minus the open service; each card photo is that service's
     banner (right part, so the subject is never cut). Heading from servicesPage.others. */
  var OSV_DROPS = [[6, 18, 22, 0], [12, 72, 12, 1.2], [88, 22, 16, .6], [94, 64, 26, 2], [50, 6, 10, 1.6], [72, 90, 14, .3], [24, 92, 18, 2.4], [36, 14, 9, 3], [64, 12, 12, .9], [3, 45, 14, 1.9], [97, 40, 10, 2.8]];
  function otherServices(currentSlug, sp, services) {
    sp = sp || {};
    var o = sp.others || {}, here = svcPath(currentSlug);
    var cards = (sp.cards || []).filter(function (c) { return c.href && c.href !== here; });
    if (!cards.length) return "";
    var drops = OSV_DROPS.map(function (d, i) {
      return '<span class="osv-dew ' + (i % 3 === 0 ? "pop" : "hop") + '" style="left:' + d[0] + "%;top:" + d[1] + "%;width:" + d[2] + "px;height:" + d[2] + "px;--t:" + d[3] + 's"></span>';
    }).join("");
    return '<section class="osv" aria-label="Other services"><span class="osv-blobs" aria-hidden="true"><i></i><i></i><i></i></span>' +
      '<span class="osv-drops" aria-hidden="true">' + drops + "</span>" +
      '<div class="osv-head"><span class="osv-eyebrow">' + esc(o.eyebrow || "Our Services") + "</span>" +
      "<h2>" + rich(o.title || "Explore Our *Other Services*") + "</h2>" +
      (o.text !== "" ? '<p class="osv-sub">' + esc(o.text || "Everything your business needs to grow online, from one trusted team.") + "</p>" : "") + "</div>" +
      '<div class="osv-slider"><button class="osv-nav prev" type="button" aria-label="Previous services">&#8249;</button><div class="osv-row">' +
      cards.map(function (c) {
        var title = String(c.title || "").replace(/\n/g, " "), pic = serviceBanner(c.href, services) || c.image;
        return '<a class="osv-card" href="' + link(c.href) + '">' +
          '<span class="osv-pic">' + (pic ? '<img src="' + esc(image(pic, 1000)) + '" alt="' + esc(title) + '" loading="lazy" decoding="async">' : "") + "</span>" +
          '<span class="osv-under"><span><strong>' + esc(title) + '</strong><span class="osv-text">' + esc(c.text) + "</span></span>" +
          '<span class="osv-go" aria-hidden="true">' + SVC_ARROW + "</span></span></a>";
      }).join("") +
      '</div><button class="osv-nav next" type="button" aria-label="Next services">&#8250;</button></div></section>';
  }

  /* ---------- Home: "Technologies We Use" (1672 x 941 design canvas, scaled to fit; stacked below 1000px) ---------- */
  var TECH_LOGOS = {"html5":"<svg viewBox=\"0 0 24 24\"><path fill=\"#E44D26\" d=\"M1.5 0h21l-1.91 21.56L11.98 24l-8.57-2.44z\"/><path fill=\"#F16529\" d=\"M12 22.03l6.96-1.93L20.6 1.77H12z\"/><text x=\"12\" y=\"17.6\" text-anchor=\"middle\" font-family=\"Arial,sans-serif\" font-size=\"14\" font-weight=\"900\" fill=\"#fff\">5</text></svg>","css3":"<svg viewBox=\"0 0 24 24\"><path fill=\"#1572B6\" d=\"M1.5 0h21l-1.91 21.56L11.98 24l-8.57-2.44z\"/><path fill=\"#33A9DC\" d=\"M12 22.03l6.96-1.93L20.6 1.77H12z\"/><text x=\"12\" y=\"17.6\" text-anchor=\"middle\" font-family=\"Arial,sans-serif\" font-size=\"14\" font-weight=\"900\" fill=\"#fff\">3</text></svg>","js":"<svg viewBox=\"0 0 24 24\"><rect width=\"24\" height=\"24\" rx=\"2\" fill=\"#F7DF1E\"/><text x=\"22\" y=\"21\" text-anchor=\"end\" font-family=\"Arial,sans-serif\" font-size=\"12.5\" font-weight=\"900\" fill=\"#1a1a1a\">JS</text></svg>","php":"<svg viewBox=\"0 0 48 26\"><ellipse cx=\"24\" cy=\"13\" rx=\"23.5\" ry=\"12.5\" fill=\"#8892BF\"/><text x=\"24\" y=\"18\" text-anchor=\"middle\" font-family=\"Arial,sans-serif\" font-size=\"15.5\" font-style=\"italic\" font-weight=\"900\" fill=\"#fff\" stroke=\"#232531\" stroke-width=\".6\">php</text></svg>","mysql":"<svg viewBox=\"0 0 24 24\"><path fill=\"#00618A\" d=\"M16.405 5.501c-.115 0-.193.014-.274.033v.013h.014c.054.104.146.18.214.273.054.107.1.214.154.32l.014-.015c.094-.066.14-.172.14-.333-.04-.047-.046-.094-.08-.14-.04-.067-.126-.1-.18-.153zM5.77 18.695h-.927a50.854 50.854 0 00-.27-4.41h-.008l-1.41 4.41H2.45l-1.4-4.41h-.01a72.892 72.892 0 00-.195 4.41H0c.055-1.966.192-3.81.41-5.53h1.15l1.335 4.064h.008l1.347-4.064h1.095c.242 2.015.384 3.86.428 5.53zm4.017-4.08c-.378 2.045-.876 3.533-1.492 4.46-.482.716-1.01 1.073-1.583 1.073-.153 0-.34-.046-.566-.138v-.494c.11.017.24.026.386.026.268 0 .483-.075.647-.222.197-.18.295-.382.295-.605 0-.155-.077-.47-.23-.944L6.23 14.615h.91l.727 2.36c.164.536.233.91.205 1.123.4-1.064.678-2.227.835-3.483zm12.325 4.08h-2.63v-5.53h.885v4.85h1.745zm-3.32.135l-1.016-.5c.09-.076.177-.158.255-.25.433-.506.648-1.258.648-2.253 0-1.83-.718-2.746-2.155-2.746-.704 0-1.254.232-1.65.697-.43.508-.646 1.256-.646 2.245 0 .972.19 1.686.574 2.14.35.41.877.615 1.583.615.264 0 .506-.033.725-.098l1.325.772.36-.622zM15.5 17.588c-.225-.36-.337-.94-.337-1.736 0-1.393.424-2.09 1.27-2.09.443 0 .77.167.977.5.224.362.336.936.336 1.723 0 1.404-.424 2.108-1.27 2.108-.445 0-.77-.167-.978-.5zm-1.658-.425c0 .47-.172.856-.516 1.156-.344.3-.803.45-1.384.45-.543 0-1.064-.172-1.573-.515l.237-.476c.438.22.833.328 1.19.328.332 0 .593-.073.783-.22a.754.754 0 00.3-.615c0-.33-.23-.61-.648-.845-.388-.213-1.163-.657-1.163-.657-.422-.307-.632-.636-.632-1.177 0-.45.157-.81.47-1.085.315-.278.72-.415 1.22-.415.512 0 .98.136 1.4.41l-.213.476a2.726 2.726 0 00-1.064-.23c-.283 0-.502.068-.654.206a.685.685 0 00-.248.524c0 .328.234.61.666.85.393.215 1.187.67 1.187.67.433.305.648.63.648 1.168zm9.382-5.852c-.535-.014-.95.04-1.297.188-.1.04-.26.04-.274.167.055.053.063.14.11.214.08.134.218.313.346.407.14.11.28.216.427.31.26.16.555.255.81.416.145.094.293.213.44.313.073.05.12.14.214.172v-.02c-.046-.06-.06-.147-.105-.214-.067-.067-.134-.127-.2-.193a3.223 3.223 0 00-.695-.675c-.214-.146-.682-.35-.77-.595l-.013-.014c.146-.013.32-.066.46-.106.227-.06.435-.047.67-.106.106-.027.213-.06.32-.094v-.06c-.12-.12-.21-.283-.334-.395a8.867 8.867 0 00-1.104-.823c-.21-.134-.476-.22-.697-.334-.08-.04-.214-.06-.26-.127-.12-.146-.19-.34-.275-.514a17.69 17.69 0 01-.547-1.163c-.12-.262-.193-.523-.34-.763-.69-1.137-1.437-1.826-2.586-2.5-.247-.14-.543-.2-.856-.274-.167-.008-.334-.02-.5-.027-.11-.047-.216-.174-.31-.235-.38-.24-1.364-.76-1.644-.072-.18.434.267.862.422 1.082.115.153.26.328.34.5.047.116.06.235.107.356.106.294.207.622.347.897.073.14.153.287.247.413.054.073.146.107.167.227-.094.136-.1.334-.154.5-.24.757-.146 1.693.194 2.25.107.166.362.534.703.393.3-.12.234-.5.32-.835.02-.08.007-.133.048-.187v.015c.094.188.188.367.274.555.206.328.566.668.867.895.16.12.287.328.487.402v-.02h-.015c-.043-.058-.1-.086-.154-.133a3.445 3.445 0 01-.35-.4 8.76 8.76 0 01-.747-1.218c-.11-.21-.202-.436-.29-.643-.04-.08-.04-.2-.107-.24-.1.146-.247.273-.32.453-.127.288-.14.642-.188 1.01-.027.007-.014 0-.027.014-.214-.052-.287-.274-.367-.46-.2-.475-.233-1.238-.06-1.785.047-.14.247-.582.167-.716-.042-.127-.174-.2-.247-.303a2.478 2.478 0 01-.24-.427c-.16-.374-.24-.788-.414-1.162-.08-.173-.22-.354-.334-.513-.127-.18-.267-.307-.368-.52-.033-.073-.08-.194-.027-.274.014-.054.042-.075.094-.09.088-.072.335.022.422.062.247.1.455.194.662.334.094.066.195.193.315.226h.14c.214.047.455.014.655.073.355.114.675.28.962.46a5.953 5.953 0 012.085 2.286c.08.154.115.295.188.455.14.33.313.663.455.982.14.315.275.636.476.897.1.14.502.213.682.286.133.06.34.115.46.188.23.14.454.3.67.454.11.076.443.243.463.378z\"/></svg>","wordpress":"<svg viewBox=\"0 0 24 24\"><path fill=\"#21759B\" d=\"M21.469 6.825c.84 1.537 1.318 3.3 1.318 5.175 0 3.979-2.156 7.456-5.363 9.325l3.295-9.527c.615-1.54.82-2.771.82-3.864 0-.405-.026-.78-.07-1.11m-7.981.105c.647-.03 1.232-.105 1.232-.105.582-.075.514-.93-.067-.899 0 0-1.755.135-2.88.135-1.064 0-2.85-.15-2.85-.15-.585-.03-.661.855-.075.885 0 0 .54.061 1.125.09l1.68 4.605-2.37 7.08L5.354 6.9c.649-.03 1.234-.1 1.234-.1.585-.075.516-.93-.065-.896 0 0-1.746.138-2.874.138-.2 0-.438-.008-.69-.015C4.911 3.15 8.235 1.215 12 1.215c2.809 0 5.365 1.072 7.286 2.833-.046-.003-.091-.009-.141-.009-1.06 0-1.812.923-1.812 1.914 0 .89.513 1.643 1.06 2.531.411.72.89 1.643.89 2.977 0 .915-.354 1.994-.821 3.479l-1.075 3.585-3.9-11.61.001.014zM12 22.784c-1.059 0-2.081-.153-3.048-.437l3.237-9.406 3.315 9.087c.024.053.05.101.078.149-1.12.393-2.325.609-3.582.609M1.211 12c0-1.564.336-3.05.935-4.39L7.29 21.709C3.694 19.96 1.212 16.271 1.211 12M12 0C5.385 0 0 5.385 0 12s5.385 12 12 12 12-5.385 12-12S18.615 0 12 0\"/></svg>","shopify":"<svg viewBox=\"0 0 24 24\"><path fill=\"#7AB55C\" d=\"M15.337 23.979l7.216-1.561s-2.604-17.613-2.625-17.73c-.018-.116-.114-.192-.211-.192s-1.929-.136-1.929-.136-1.275-1.274-1.439-1.411c-.045-.037-.075-.057-.121-.074l-.914 21.104h.023zM11.71 11.305s-.81-.424-1.774-.424c-1.447 0-1.504.906-1.504 1.141 0 1.232 3.24 1.715 3.24 4.629 0 2.295-1.44 3.76-3.406 3.76-2.354 0-3.54-1.465-3.54-1.465l.646-2.086s1.245 1.066 2.28 1.066c.675 0 .975-.545.975-.932 0-1.619-2.654-1.694-2.654-4.359-.034-2.237 1.571-4.416 4.827-4.416 1.257 0 1.875.361 1.875.361l-.945 2.715-.02.01zM11.17.83c.136 0 .271.038.405.135-.984.465-2.064 1.639-2.508 3.992-.656.213-1.293.405-1.889.578C7.697 3.75 8.951.84 11.17.84V.83zm1.235 2.949v.135c-.754.232-1.583.484-2.394.736.466-1.777 1.333-2.645 2.085-2.971.193.501.309 1.176.309 2.1zm.539-2.234c.694.074 1.141.867 1.429 1.755-.349.114-.735.231-1.158.366v-.252c0-.752-.096-1.371-.271-1.871v.002zm2.992 1.289c-.02 0-.06.021-.078.021s-.289.075-.714.21c-.423-1.233-1.176-2.37-2.508-2.37h-.115C12.135.209 11.669 0 11.265 0 8.159 0 6.675 3.877 6.21 5.846c-1.194.365-2.063.636-2.16.674-.675.213-.694.232-.772.87-.075.462-1.83 14.063-1.83 14.063L15.009 24l.927-21.166z\"/></svg>","woo":"<svg viewBox=\"0 0 48 28\"><rect width=\"48\" height=\"22\" rx=\"5\" fill=\"#7F54B3\"/><path d=\"M10 22l2 6 6-6z\" fill=\"#7F54B3\"/><text x=\"24\" y=\"16.5\" text-anchor=\"middle\" font-family=\"Arial,sans-serif\" font-size=\"14\" font-weight=\"900\" fill=\"#fff\">Woo</text></svg>","laravel":"<svg viewBox=\"0 0 24 24\"><path fill=\"#FF2D20\" d=\"M23.642 5.43a.364.364 0 01.014.1v5.149c0 .135-.073.26-.189.326l-4.323 2.49v4.934a.378.378 0 01-.188.326L9.93 23.949a.316.316 0 01-.066.027c-.008.002-.016.008-.024.01a.348.348 0 01-.192 0c-.011-.002-.02-.008-.03-.012-.02-.008-.042-.014-.062-.025L.533 18.755a.376.376 0 01-.189-.326V2.974c0-.033.005-.066.014-.098.003-.012.01-.02.014-.032a.369.369 0 01.023-.058c.004-.013.015-.022.023-.033l.033-.045c.012-.01.025-.018.037-.027.014-.012.027-.024.041-.034H.53L5.043.05a.375.375 0 01.375 0L9.93 2.647h.002c.015.01.027.021.04.033l.038.027c.013.014.02.03.033.045.008.011.02.021.025.033.01.02.017.038.024.058.003.011.01.021.013.032.01.031.014.064.014.098v9.652l3.76-2.164V5.527c0-.033.004-.066.013-.098.003-.01.01-.02.013-.032a.487.487 0 01.024-.059c.007-.012.018-.02.025-.033.012-.015.021-.03.033-.043.012-.012.025-.02.037-.028.014-.01.026-.023.041-.032h.001l4.513-2.598a.375.375 0 01.375 0l4.513 2.598c.016.01.027.021.042.031.012.01.025.018.036.028.013.014.022.03.034.044.008.012.019.021.024.033.011.02.018.04.024.06.006.01.012.021.015.032zm-.74 5.032V6.179l-1.578.908-2.182 1.256v4.283zm-4.51 7.75v-4.287l-2.147 1.225-6.126 3.498v4.325zM1.093 3.624v14.588l8.273 4.761v-4.325l-4.322-2.445-.002-.003H5.04c-.014-.01-.025-.021-.04-.031-.011-.01-.024-.018-.035-.027l-.001-.002c-.013-.012-.021-.025-.031-.04-.01-.011-.021-.022-.028-.036h-.002c-.008-.014-.013-.031-.02-.047-.006-.016-.014-.027-.018-.043a.49.49 0 01-.008-.057c-.002-.014-.006-.027-.006-.041V5.789l-2.18-1.257zM5.23.81L1.47 2.974l3.76 2.164 3.758-2.164zm1.956 13.505l2.182-1.256V3.624l-1.58.91-2.182 1.255v9.435zm11.581-10.95l-3.76 2.163 3.76 2.163 3.759-2.164zm-.376 4.978L16.21 7.087 14.63 6.18v4.283l2.182 1.256 1.58.908zm-8.65 9.654l5.514-3.148 2.756-1.572-3.757-2.163-4.323 2.489-3.941 2.27z\"/></svg>","react":"<svg viewBox=\"0 0 24 24\"><path fill=\"#00B4E6\" d=\"M14.23 12.004a2.236 2.236 0 0 1-2.235 2.236 2.236 2.236 0 0 1-2.236-2.236 2.236 2.236 0 0 1 2.235-2.236 2.236 2.236 0 0 1 2.236 2.236zm2.648-10.69c-1.346 0-3.107.96-4.888 2.622-1.78-1.653-3.542-2.602-4.887-2.602-.41 0-.783.093-1.106.278-1.375.793-1.683 3.264-.973 6.365C1.98 8.917 0 10.42 0 12.004c0 1.59 1.99 3.097 5.043 4.03-.704 3.113-.39 5.588.988 6.38.32.187.69.275 1.102.275 1.345 0 3.107-.96 4.888-2.624 1.78 1.654 3.542 2.603 4.887 2.603.41 0 .783-.09 1.106-.275 1.374-.792 1.683-3.263.973-6.365C22.02 15.096 24 13.59 24 12.004c0-1.59-1.99-3.097-5.043-4.032.704-3.11.39-5.587-.988-6.38-.318-.184-.688-.277-1.092-.278zm-.005 1.09v.006c.225 0 .406.044.558.127.666.382.955 1.835.73 3.704-.054.46-.142.945-.25 1.44-.96-.236-2.006-.417-3.107-.534-.66-.905-1.345-1.727-2.035-2.447 1.592-1.48 3.087-2.292 4.105-2.295zm-9.77.02c1.012 0 2.514.808 4.11 2.28-.686.72-1.37 1.537-2.02 2.442-1.107.117-2.154.298-3.113.538-.112-.49-.195-.964-.254-1.42-.23-1.868.054-3.32.714-3.707.19-.09.4-.127.563-.132zm4.882 3.05c.455.468.91.992 1.36 1.564-.44-.02-.89-.034-1.345-.034-.46 0-.915.01-1.36.034.44-.572.895-1.096 1.345-1.565zM12 8.1c.74 0 1.477.034 2.202.093.406.582.802 1.203 1.183 1.86.372.64.71 1.29 1.018 1.946-.308.655-.646 1.31-1.013 1.95-.38.66-.773 1.288-1.18 1.87-.728.063-1.466.098-2.21.098-.74 0-1.477-.035-2.202-.093-.406-.582-.802-1.204-1.183-1.86-.372-.64-.71-1.29-1.018-1.946.303-.657.646-1.313 1.013-1.954.38-.66.773-1.286 1.18-1.868.728-.064 1.466-.098 2.21-.098zm-3.635.254c-.24.377-.48.763-.704 1.16-.225.39-.435.782-.635 1.174-.265-.656-.49-1.31-.676-1.947.64-.15 1.315-.283 2.015-.386zm7.26 0c.695.103 1.365.23 2.006.387-.18.632-.405 1.282-.66 1.933-.2-.39-.41-.783-.64-1.174-.225-.392-.465-.774-.705-1.146zm3.063.675c.484.15.944.317 1.375.498 1.732.74 2.852 1.708 2.852 2.476-.005.768-1.125 1.74-2.857 2.475-.42.18-.88.342-1.355.493-.28-.958-.646-1.956-1.1-2.98.45-1.017.81-2.01 1.085-2.964zm-13.395.004c.278.96.645 1.957 1.1 2.98-.45 1.017-.812 2.01-1.086 2.964-.484-.15-.944-.318-1.37-.5-1.732-.737-2.852-1.706-2.852-2.474 0-.768 1.12-1.742 2.852-2.476.42-.18.88-.342 1.356-.494zm11.678 4.28c.265.657.49 1.312.676 1.948-.64.157-1.316.29-2.016.39.24-.375.48-.762.705-1.158.225-.39.435-.788.636-1.18zm-9.945.02c.2.392.41.783.64 1.175.23.39.465.772.705 1.143-.695-.102-1.365-.23-2.006-.386.18-.63.406-1.282.66-1.933zM17.92 16.32c.112.493.2.968.254 1.423.23 1.868-.054 3.32-.714 3.708-.147.09-.338.128-.563.128-1.012 0-2.514-.807-4.11-2.28.686-.72 1.37-1.536 2.02-2.44 1.107-.118 2.154-.3 3.113-.54zm-11.83.01c.96.234 2.006.415 3.107.532.66.905 1.345 1.727 2.035 2.446-1.595 1.483-3.092 2.295-4.11 2.295-.22-.005-.406-.05-.553-.132-.666-.38-.955-1.834-.73-3.703.054-.46.142-.944.25-1.438zm4.56.64c.44.02.89.034 1.345.034.46 0 .915-.01 1.36-.034-.44.572-.895 1.095-1.345 1.565-.455-.47-.91-.993-1.36-1.565z\"/></svg>","next":"<svg viewBox=\"0 0 24 24\"><path fill=\"#111\" d=\"M18.665 21.978C16.758 23.255 14.465 24 12 24 5.377 24 0 18.623 0 12S5.377 0 12 0s12 5.377 12 12c0 3.583-1.574 6.801-4.067 9.001L9.219 7.2H7.2v9.596h1.615V9.251l9.85 12.727Zm-3.332-8.533 1.6 2.061V7.2h-1.6v6.245Z\"/></svg>","node":"<svg viewBox=\"0 0 24 24\"><path fill=\"#5FA04E\" d=\"M11.998,24c-0.321,0-0.641-0.084-0.922-0.247l-2.936-1.737c-0.438-0.245-0.224-0.332-0.08-0.383 c0.585-0.203,0.703-0.25,1.328-0.604c0.065-0.037,0.151-0.023,0.218,0.017l2.256,1.339c0.082,0.045,0.197,0.045,0.272,0l8.795-5.076 c0.082-0.047,0.134-0.141,0.134-0.238V6.921c0-0.099-0.053-0.192-0.137-0.242l-8.791-5.072c-0.081-0.047-0.189-0.047-0.271,0 L3.075,6.68C2.99,6.729,2.936,6.825,2.936,6.921v10.15c0,0.097,0.054,0.189,0.139,0.235l2.409,1.392 c1.307,0.654,2.108-0.116,2.108-0.89V7.787c0-0.142,0.114-0.253,0.256-0.253h1.115c0.139,0,0.255,0.112,0.255,0.253v10.021 c0,1.745-0.95,2.745-2.604,2.745c-0.508,0-0.909,0-2.026-0.551L2.28,18.675c-0.57-0.329-0.922-0.945-0.922-1.604V6.921 c0-0.659,0.353-1.275,0.922-1.603l8.795-5.082c0.557-0.315,1.296-0.315,1.848,0l8.794,5.082c0.57,0.329,0.924,0.944,0.924,1.603 v10.15c0,0.659-0.354,1.273-0.924,1.604l-8.794,5.078C12.643,23.916,12.324,24,11.998,24z M19.099,13.993 c0-1.9-1.284-2.406-3.987-2.763c-2.731-0.361-3.009-0.548-3.009-1.187c0-0.528,0.235-1.233,2.258-1.233 c1.807,0,2.473,0.389,2.747,1.607c0.024,0.115,0.129,0.199,0.247,0.199h1.141c0.071,0,0.138-0.031,0.186-0.081 c0.048-0.054,0.074-0.123,0.067-0.196c-0.177-2.098-1.571-3.076-4.388-3.076c-2.508,0-4.004,1.058-4.004,2.833 c0,1.925,1.488,2.457,3.895,2.695c2.88,0.282,3.103,0.703,3.103,1.269c0,0.983-0.789,1.402-2.642,1.402 c-2.327,0-2.839-0.584-3.011-1.742c-0.02-0.124-0.126-0.215-0.253-0.215h-1.137c-0.141,0-0.254,0.112-0.254,0.253 c0,1.482,0.806,3.248,4.655,3.248C17.501,17.007,19.099,15.91,19.099,13.993z\"/></svg>","flutter":"<svg viewBox=\"0 0 24 24\"><path fill=\"#47C5FB\" d=\"M14.31.0L2.47 11.84l3.66 3.66L21.64 0z\"/><path fill=\"#47C5FB\" d=\"M14.31 11.06l-6.31 6.31 3.66 3.66 3.66-3.66 6.31-6.31z\"/><path fill=\"#00569E\" d=\"M11.66 21.03L14.31 24h7.33l-6.31-6.32z\"/><path fill=\"#00B5F8\" d=\"M8 17.37l3.66-3.66 3.66 3.66-3.66 3.66z\"/></svg>","gads":"<svg viewBox=\"0 0 24 24\"><rect x=\"12\" y=\"0.5\" width=\"6.6\" height=\"23\" rx=\"3.3\" fill=\"#4285F4\" transform=\"rotate(-30 15.3 12)\"/><rect x=\"5.4\" y=\"0.5\" width=\"6.6\" height=\"23\" rx=\"3.3\" fill=\"#FBBC04\" transform=\"rotate(30 8.7 12)\"/><circle cx=\"4.6\" cy=\"19.4\" r=\"3.5\" fill=\"#34A853\"/></svg>","ganalytics":"<svg viewBox=\"0 0 24 24\"><rect x=\"16.5\" y=\"1\" width=\"6\" height=\"22\" rx=\"3\" fill=\"#F9AB00\"/><rect x=\"9\" y=\"8.5\" width=\"6\" height=\"14.5\" rx=\"3\" fill=\"#E37400\"/><circle cx=\"4.5\" cy=\"19.9\" r=\"3\" fill=\"#E37400\"/></svg>","gsc":"<svg viewBox=\"0 0 24 24\"><rect x=\"2\" y=\"7\" width=\"20\" height=\"14\" rx=\"2.5\" fill=\"#E8EAED\"/><rect x=\"2\" y=\"7\" width=\"20\" height=\"5\" rx=\"2.5\" fill=\"#4285F4\"/><rect x=\"8.5\" y=\"3.5\" width=\"7\" height=\"4.5\" rx=\"1.2\" fill=\"none\" stroke=\"#5F6368\" stroke-width=\"1.6\"/><circle cx=\"15.5\" cy=\"16.5\" r=\"3.6\" fill=\"#fff\" stroke=\"#34A853\" stroke-width=\"1.8\"/><path d=\"M18 19l3 3\" stroke=\"#34A853\" stroke-width=\"2\" stroke-linecap=\"round\"/><circle cx=\"15.5\" cy=\"16.5\" r=\"1.4\" fill=\"#FBBC04\"/></svg>","gbp":"<svg viewBox=\"0 0 24 24\"><path d=\"M3 9.5h18V21a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z\" fill=\"#4285F4\"/><path d=\"M2 4h20l1 5.5H1z\" fill=\"#3367D6\"/><path d=\"M2 4h5l-.6 5.5H1zM12 4h5l1 5.5h-6z\" fill=\"#4285F4\"/><path d=\"M7 4h5v5.5H6.4z\" fill=\"#5E97F6\"/><circle cx=\"16\" cy=\"16.5\" r=\"4.2\" fill=\"#fff\"/><text x=\"16\" y=\"19.3\" text-anchor=\"middle\" font-family=\"Arial,sans-serif\" font-size=\"7.5\" font-weight=\"900\" fill=\"#4285F4\">G</text></svg>","meta":"<svg viewBox=\"0 0 24 24\"><path fill=\"#0081FB\" d=\"M6.915 4.03c-1.968 0-3.683 1.28-4.871 3.113C.704 9.208 0 11.883 0 14.449c0 .706.07 1.369.21 1.973a6.624 6.624 0 0 0 .265.86 5.297 5.297 0 0 0 .371.761c.696 1.159 1.818 1.927 3.593 1.927 1.497 0 2.633-.671 3.965-2.444.76-1.012 1.144-1.626 2.663-4.32l.756-1.339.186-.325c.061.1.121.196.183.3l2.152 3.595c.724 1.21 1.665 2.556 2.47 3.314 1.046.987 1.992 1.22 3.06 1.22 1.075 0 1.876-.355 2.455-.843a3.743 3.743 0 0 0 .81-.973c.542-.939.861-2.127.861-3.745 0-2.72-.681-5.357-2.084-7.45-1.282-1.912-2.957-2.93-4.716-2.93-1.047 0-2.088.467-3.053 1.308-.652.57-1.257 1.29-1.82 2.05-.69-.875-1.335-1.547-1.958-2.056-1.182-.966-2.315-1.303-3.454-1.303zm10.16 2.053c1.147 0 2.188.758 2.992 1.999 1.132 1.748 1.647 4.195 1.647 6.4 0 1.548-.368 2.9-1.839 2.9-.58 0-1.027-.23-1.664-1.004-.496-.601-1.343-1.878-2.832-4.358l-.617-1.028a44.908 44.908 0 0 0-1.255-1.98c.07-.109.141-.224.211-.327 1.12-1.667 2.118-2.602 3.358-2.602zm-10.201.553c1.265 0 2.058.791 2.675 1.446.307.327.737.871 1.234 1.579l-1.02 1.566c-.757 1.163-1.882 3.017-2.837 4.338-1.191 1.649-1.81 1.817-2.486 1.817-.524 0-1.038-.237-1.383-.794-.263-.426-.464-1.13-.464-2.046 0-2.221.63-4.535 1.66-6.088.454-.687.964-1.226 1.533-1.533a2.264 2.264 0 0 1 1.088-.285z\"/></svg>","semrush":"<svg viewBox=\"0 0 24 24\"><path fill=\"#FF642D\" d=\"M20.698 11.911c0 .444-.226.516-.79.516-.596 0-.706-.1-.77-.554-.118-1.152-.896-2.13-2.201-2.24-.418-.034-.518-.19-.518-.706 0-.48.074-.708.446-.708 2.265.01 3.833 1.832 3.833 3.69v.002zm3.3 0c0-3.456-2.338-7.11-7.74-7.11H5.52c-.218 0-.354.11-.354.31 0 .109.082.209.156.26.388.31.97.654 1.73 1.036.743.372 1.323.616 1.903.852.246.1.336.208.336.344 0 .19-.136.308-.4.308H.372c-.254 0-.372.164-.372.326 0 .136.044.254.162.372.69.726 1.796 1.596 3.4 2.604 1.466.91 2.98 1.74 4.533 2.492.236.11.308.236.308.372-.008.154-.126.28-.4.28H4.1c-.216 0-.344.12-.344.3 0 .1.08.226.19.326.888.808 2.311 1.688 4.207 2.494 2.53 1.08 5.094 1.721 7.98 1.721 5.465 0 7.867-4.087 7.867-7.289l-.002.002zm-7.133 5.104c-2.794 0-5.132-2.276-5.132-5.114 0-2.794 2.33-5.04 5.132-5.04 2.863 0 5.111 2.24 5.111 5.04a5.086 5.086 0 0 1-5.111 5.114z\"/></svg>","hostinger":"<svg viewBox=\"0 0 24 24\"><path fill=\"#673DE6\" d=\"M16.415 0v7.16l5.785 3.384V2.949L16.415 0ZM1.8 0v11.237h18.815L14.89 8.09l-7.457-.003V3.024L1.8 0Zm14.615 20.894v-5.019l-7.514-.005c.007.033-5.82-3.197-5.82-3.197l19.119.091V24l-5.785-3.106ZM1.8 13.551v7.343l5.633 2.949v-6.988L1.8 13.551Z\"/></svg>","cpanel":"<svg viewBox=\"0 0 30 24\"><text x=\"15\" y=\"19\" text-anchor=\"middle\" font-family=\"Arial Black,Arial,sans-serif\" font-size=\"19\" font-style=\"italic\" font-weight=\"900\" fill=\"#FF6C2C\" letter-spacing=\"-1.5\">cP</text></svg>","cloudflare":"<svg viewBox=\"0 0 24 24\"><path fill=\"#F38020\" d=\"M16.5088 16.8447c.1475-.5068.0908-.9707-.1553-1.3154-.2246-.3164-.6045-.499-1.0615-.5205l-8.6592-.1123a.1559.1559 0 0 1-.1333-.0713c-.0283-.042-.0351-.0986-.021-.1553.0278-.084.1123-.1484.2036-.1562l8.7359-.1123c1.0351-.0489 2.1601-.8868 2.5537-1.9136l.499-1.3013c.0215-.0561.0293-.1128.0147-.168-.5625-2.5463-2.835-4.4453-5.5499-4.4453-2.5039 0-4.6284 1.6177-5.3876 3.8614-.4927-.3658-1.1187-.5625-1.794-.499-1.2026.119-2.1665 1.083-2.2861 2.2856-.0283.31-.0069.6128.0635.894C1.5683 13.171 0 14.7754 0 16.752c0 .1748.0142.3515.0352.5273.0141.083.0844.1475.1689.1475h15.9814c.0909 0 .1758-.0645.2032-.1553l.12-.4268zm2.7568-5.5634c-.0771 0-.1611 0-.2383.0112-.0566 0-.1054.0415-.127.0976l-.3378 1.1744c-.1475.5068-.0918.9707.1543 1.3164.2256.3164.6055.498 1.0625.5195l1.8437.1133c.0557 0 .1055.0263.1329.0703.0283.043.0351.1074.0214.1562-.0283.084-.1132.1485-.204.1553l-1.921.1123c-1.041.0488-2.1582.8867-2.5527 1.914l-.1406.3585c-.0283.0713.0215.1416.0986.1416h6.5977c.0771 0 .1474-.0489.169-.126.1122-.4082.1757-.837.1757-1.2803 0-2.6025-2.125-4.727-4.7344-4.727\"/></svg>","github":"<svg viewBox=\"0 0 24 24\"><path fill=\"#181717\" d=\"M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12\"/></svg>","ssl":"<svg viewBox=\"0 0 24 24\"><path d=\"M12 1l9 3.5v6.5c0 5.6-3.8 10.4-9 12-5.2-1.6-9-6.4-9-12V4.5z\" fill=\"#3DAE4A\"/><path d=\"M12 2.6l7.6 3v5.6c0 4.8-3.2 8.9-7.6 10.3-4.4-1.4-7.6-5.5-7.6-10.3V5.6z\" fill=\"none\" stroke=\"#fff\" stroke-width=\".9\" opacity=\".8\"/><text x=\"12\" y=\"14\" text-anchor=\"middle\" font-family=\"Arial,sans-serif\" font-size=\"6.6\" font-weight=\"900\" fill=\"#fff\">SSL</text></svg>","figma":"<svg viewBox=\"0 0 16 24\"><path d=\"M4 24a4 4 0 0 0 4-4v-4H4a4 4 0 0 0 0 8z\" fill=\"#0ACF83\"/><path d=\"M0 12a4 4 0 0 1 4-4h4v8H4a4 4 0 0 1-4-4z\" fill=\"#A259FF\"/><path d=\"M0 4a4 4 0 0 1 4-4h4v8H4a4 4 0 0 1-4-4z\" fill=\"#F24E1E\"/><path d=\"M8 0h4a4 4 0 0 1 0 8H8z\" fill=\"#FF7262\"/><circle cx=\"12\" cy=\"12\" r=\"4\" fill=\"#1ABCFE\"/></svg>","ps":"<svg viewBox=\"0 0 24 24\"><rect width=\"24\" height=\"24\" rx=\"4.5\" fill=\"#001E36\"/><text x=\"12\" y=\"16.6\" text-anchor=\"middle\" font-family=\"Arial,sans-serif\" font-size=\"11.5\" font-weight=\"700\" fill=\"#31A8FF\">Ps</text></svg>","ai":"<svg viewBox=\"0 0 24 24\"><rect width=\"24\" height=\"24\" rx=\"4.5\" fill=\"#330000\"/><text x=\"12\" y=\"16.6\" text-anchor=\"middle\" font-family=\"Arial,sans-serif\" font-size=\"11.5\" font-weight=\"700\" fill=\"#FF9A00\">Ai</text></svg>","canva":"<svg viewBox=\"0 0 24 24\"><defs><linearGradient id=\"cvg\" x1=\"0\" y1=\"1\" x2=\"1\" y2=\"0\"><stop offset=\"0\" stop-color=\"#7D2AE8\"/><stop offset=\".55\" stop-color=\"#3D7BE8\"/><stop offset=\"1\" stop-color=\"#00C4CC\"/></linearGradient></defs><rect width=\"24\" height=\"24\" rx=\"6\" fill=\"url(#cvg)\"/><text x=\"12\" y=\"14.6\" text-anchor=\"middle\" font-family=\"'Brush Script MT','Segoe Script',cursive\" font-size=\"8.2\" font-style=\"italic\" font-weight=\"700\" fill=\"#fff\">Canva</text></svg>","whatsapp":"<svg viewBox=\"0 0 24 24\"><path fill=\"#25D366\" d=\"M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z\"/></svg>","zapier":"<svg viewBox=\"0 0 24 24\"><g stroke=\"#FF4F00\" stroke-width=\"4.2\" stroke-linecap=\"butt\"><path d=\"M12 1v22M1 12h22M4.2 4.2l15.6 15.6M19.8 4.2L4.2 19.8\"/></g><circle cx=\"12\" cy=\"12\" r=\"3.2\" fill=\"#fff\"/></svg>","razorpay":"<svg viewBox=\"0 0 24 24\"><path fill=\"#2B83EA\" d=\"M22.436 0l-11.91 7.773-1.174 4.276 6.625-4.297L11.65 24h4.391l6.395-24zM14.26 10.098L3.389 17.166 1.564 24h9.008l3.688-13.902Z\"/></svg>"};
  var TECH_ICONS = {"web":"<svg viewBox=\"0 0 48 48\" fill=\"none\" stroke=\"#F47721\" stroke-width=\"2.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"6\" y=\"9\" width=\"36\" height=\"24\" rx=\"2.5\"/><path d=\"M2 38h44M19 21l-4 3 4 3M29 21l4 3-4 3M25.5 18.5l-3 11\"/></svg>","layers":"<svg viewBox=\"0 0 48 48\" fill=\"none\" stroke=\"#F47721\" stroke-width=\"2.6\" stroke-linejoin=\"round\"><path d=\"M24 6l19 9-19 9-19-9z\"/><path d=\"M5 23l19 9 19-9\"/><path d=\"M5 31l19 9 19-9\"/></svg>","pen":"<svg viewBox=\"0 0 48 48\" fill=\"none\" stroke=\"#F47721\" stroke-width=\"2.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M24 4l10 17-10 19-10-19z\"/><circle cx=\"24\" cy=\"23\" r=\"3\"/><path d=\"M24 4v16M17 40h14v4H17z\"/></svg>","chart":"<svg viewBox=\"0 0 48 48\"><g fill=\"#F47721\"><rect x=\"6\" y=\"30\" width=\"7\" height=\"14\" rx=\"1\"/><rect x=\"17\" y=\"24\" width=\"7\" height=\"20\" rx=\"1\"/><rect x=\"28\" y=\"18\" width=\"7\" height=\"26\" rx=\"1\"/></g><path d=\"M5 24l12-9 8 6 15-13\" fill=\"none\" stroke=\"#F47721\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M33 7h8v8\" fill=\"none\" stroke=\"#F47721\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>","cloud":"<svg viewBox=\"0 0 48 48\" fill=\"none\" stroke=\"#F47721\" stroke-width=\"2.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M14 21a9 9 0 0 1 17.5-3A7 7 0 0 1 36 31H13a6 6 0 0 1 1-10z\"/><rect x=\"8\" y=\"31\" width=\"32\" height=\"7\" rx=\"2\"/><rect x=\"8\" y=\"38\" width=\"32\" height=\"7\" rx=\"2\"/><path d=\"M13 34.5h3M13 41.5h3\"/></svg>","gear":"<svg viewBox=\"0 0 48 48\" fill=\"none\" stroke=\"#F47721\" stroke-width=\"2.6\" stroke-linejoin=\"round\"><path d=\"M21 4h6l1 5 4 2 4.5-3 4.2 4.2-3 4.5 2 4 5 1v6l-5 1-2 4 3 4.5-4.2 4.2-4.5-3-4 2-1 5h-6l-1-5-4-2-4.5 3-4.2-4.2 3-4.5-2-4-5-1v-6l5-1 2-4-3-4.5L11.5 8l4.5 3 4-2z\"/><circle cx=\"24\" cy=\"24\" r=\"7\"/></svg>"};
  var TECH_LAYOUT = [{"cls":"p1","box":[55,140,591,179],"badge":[132,192],"div":190,"head":[215,165],"rows":[[192,184,430,58],[190,248,432,56]]},{"cls":"p2","box":[38,335,557,133],"badge":[110,385],"div":167,"head":[190,365],"rows":[[172,387,413,65]]},{"cls":"p3","box":[72,481,578,126],"badge":[150,529],"div":210,"head":[227,507],"rows":[[212,527,428,70]]},{"cls":"p4","box":[1045,140,577,188],"badge":[1107,184],"div":1163,"head":[1188,164],"rows":[[1167,184,431,65],[1140,253,458,62]]},{"cls":"p5","box":[1068,347,567,121],"badge":[1124,393],"div":1183,"head":[1200,371],"rows":[[1185,393,435,60]]},{"cls":"p6","box":[1023,483,594,124],"badge":[1092,528],"div":1155,"head":[1175,507],"rows":[[1155,527,427,70]]}];
  var TECH_SC = "<svg class=\"te-emblem\" viewBox=\"600 260 480 500\" aria-hidden=\"true\">\n <defs>\n  <radialGradient id=\"teGl\" cx=\".5\" cy=\".5\" r=\".5\"><stop offset=\"0\" stop-color=\"#ffb26b\" stop-opacity=\".75\"/><stop offset=\"1\" stop-color=\"#ffb26b\" stop-opacity=\"0\"/></radialGradient>\n  <linearGradient id=\"tePed\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffe6d2\"/><stop offset=\".6\" stop-color=\"#ffc48f\"/><stop offset=\"1\" stop-color=\"#ff9d4d\"/></linearGradient>\n  <linearGradient id=\"teSide\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffe1c8\"/><stop offset=\"1\" stop-color=\"#f9a95e\"/></linearGradient>\n  <linearGradient id=\"teRim\" x1=\"0\" y1=\"0\" x2=\".3\" y2=\"1\"><stop offset=\"0\" stop-color=\"#fff6f1\"/><stop offset=\".6\" stop-color=\"#ffe6d6\"/><stop offset=\"1\" stop-color=\"#ffc48c\"/></linearGradient>\n  <linearGradient id=\"teFace\" x1=\"0\" y1=\"0\" x2=\".2\" y2=\"1\"><stop offset=\"0\" stop-color=\"#fdf4f1\"/><stop offset=\".7\" stop-color=\"#fbebe7\"/><stop offset=\"1\" stop-color=\"#fbdcca\"/></linearGradient>\n  <linearGradient id=\"teS2\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#55163f\"/><stop offset=\"1\" stop-color=\"#33091f\"/></linearGradient>\n  <linearGradient id=\"teC2\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffab2e\"/><stop offset=\".55\" stop-color=\"#f6861d\"/><stop offset=\"1\" stop-color=\"#e9670f\"/></linearGradient>\n  <filter id=\"teBlur8\"><feGaussianBlur stdDeviation=\"8\"/></filter><filter id=\"teBlur3\"><feGaussianBlur stdDeviation=\"3\"/></filter>\n  <clipPath id=\"teFaceClip\"><path d=\"M799.9 321.4Q838 286 876.1 321.4L1005.9 441.6Q1044 477 1005.9 512.4L876.1 632.6Q838 668 799.9 632.6L670.1 512.4Q632 477 670.1 441.6Z\"/></clipPath><clipPath id=\"teRimClip\"><path d=\"M794.1 305.9Q838 265 881.9 305.9L1022.1 436.1Q1066 477 1022.1 517.9L881.9 648.1Q838 689 794.1 648.1L653.9 517.9Q610 477 653.9 436.1Z\"/></clipPath>\n  <linearGradient id=\"teSheen\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#fff\" stop-opacity=\".95\"/><stop offset=\".38\" stop-color=\"#fff\" stop-opacity=\".55\"/><stop offset=\".5\" stop-color=\"#fff\" stop-opacity=\"0\"/></linearGradient>\n  <linearGradient id=\"teRimLight\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#fff\"/><stop offset=\".5\" stop-color=\"#fff\" stop-opacity=\".2\"/><stop offset=\".75\" stop-color=\"#ffd29e\" stop-opacity=\".6\"/><stop offset=\"1\" stop-color=\"#ff9c3c\"/></linearGradient>\n  <radialGradient id=\"teGlare\" cx=\".5\" cy=\".5\" r=\".5\"><stop offset=\"0\" stop-color=\"#fff\" stop-opacity=\".9\"/><stop offset=\"1\" stop-color=\"#fff\" stop-opacity=\"0\"/></radialGradient>\n  <radialGradient id=\"teInner\" cx=\".5\" cy=\".85\" r=\".6\"><stop offset=\"0\" stop-color=\"#ffb36b\" stop-opacity=\".55\"/><stop offset=\"1\" stop-color=\"#ffb36b\" stop-opacity=\"0\"/></radialGradient>\n  <filter id=\"teFrost\" x=\"0\" y=\"0\" width=\"1\" height=\"1\"><feTurbulence type=\"fractalNoise\" baseFrequency=\".9\" numOctaves=\"2\" seed=\"4\"/><feColorMatrix values=\"0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .55 0\"/></filter>\n  <filter id=\"teBlur12\"><feGaussianBlur stdDeviation=\"12\"/></filter>\n  <linearGradient id=\"teBevel\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#fff\"/><stop offset=\".45\" stop-color=\"#fff\" stop-opacity=\".6\"/><stop offset=\".62\" stop-color=\"#ffcf9d\" stop-opacity=\".5\"/><stop offset=\"1\" stop-color=\"#f28a3a\"/></linearGradient>\n </defs>\n <ellipse cx=\"838\" cy=\"712\" rx=\"210\" ry=\"48\" fill=\"url(#teGl)\"/>\n <path d=\"M793.8 386.6Q838 346 882.2 386.6L1015.8 509.4Q1060 550 1015.8 590.6L882.2 713.4Q838 754 793.8 713.4L660.2 590.6Q616 550 660.2 509.4Z\" fill=\"url(#tePed)\" opacity=\".38\"/>\n <path d=\"M793.8 386.6Q838 346 882.2 386.6L1015.8 509.4Q1060 550 1015.8 590.6L882.2 713.4Q838 754 793.8 713.4L660.2 590.6Q616 550 660.2 509.4Z\" fill=\"none\" stroke=\"#fff\" stroke-width=\"1.5\" opacity=\".35\"/>\n <path d=\"M793.8 363.5Q838 323 882.2 363.5L1019.8 489.5Q1064 530 1019.8 570.5L882.2 696.5Q838 737 793.8 696.5L656.2 570.5Q612 530 656.2 489.5Z\" fill=\"url(#tePed)\" opacity=\".75\"/>\n <path d=\"M793.8 363.5Q838 323 882.2 363.5L1019.8 489.5Q1064 530 1019.8 570.5L882.2 696.5Q838 737 793.8 696.5L656.2 570.5Q612 530 656.2 489.5Z\" fill=\"none\" stroke=\"#ffe3c7\" stroke-width=\"2.5\"/>\n <path d=\"M798.1 376.4Q838 340 877.9 376.4L1006.1 493.6Q1046 530 1006.1 566.4L877.9 683.6Q838 720 798.1 683.6L669.9 566.4Q630 530 669.9 493.6Z\" fill=\"none\" stroke=\"#ff9a45\" stroke-width=\"4\" opacity=\".25\" filter=\"url(#teBlur3)\"/>\n <path d=\"M794.1 319.9Q838 279 881.9 319.9L1022.1 450.1Q1066 491 1022.1 531.9L881.9 662.1Q838 703 794.1 662.1L653.9 531.9Q610 491 653.9 450.1Z\" fill=\"url(#teSide)\"/>\n <path d=\"M794.1 305.9Q838 265 881.9 305.9L1022.1 436.1Q1066 477 1022.1 517.9L881.9 648.1Q838 689 794.1 648.1L653.9 517.9Q610 477 653.9 436.1Z\" fill=\"url(#teRim)\"/>\n <path d=\"M794.1 305.9Q838 265 881.9 305.9L1022.1 436.1Q1066 477 1022.1 517.9L881.9 648.1Q838 689 794.1 648.1L653.9 517.9Q610 477 653.9 436.1Z\" fill=\"none\" stroke=\"#fff\" stroke-width=\"2.5\" opacity=\".95\"/>\n <path d=\"M798.3 322.6Q838 286 877.7 322.6L1008.3 443.4Q1048 480 1008.3 516.6L877.7 637.4Q838 674 798.3 637.4L667.7 516.6Q628 480 667.7 443.4Z\" fill=\"none\" stroke=\"#ffb26b\" stroke-width=\"5\" opacity=\".45\" filter=\"url(#teBlur3)\"/>\n <path d=\"M799.9 321.4Q838 286 876.1 321.4L1005.9 441.6Q1044 477 1005.9 512.4L876.1 632.6Q838 668 799.9 632.6L670.1 512.4Q632 477 670.1 441.6Z\" fill=\"url(#teFace)\"/>\n <path d=\"M799.9 321.4Q838 286 876.1 321.4L1005.9 441.6Q1044 477 1005.9 512.4L876.1 632.6Q838 668 799.9 632.6L670.1 512.4Q632 477 670.1 441.6Z\" fill=\"none\" stroke=\"#fff\" stroke-width=\"2.2\"/>\n <path d=\"M802.7 327.6Q838 295 873.3 327.6L999.7 444.4Q1035 477 999.7 509.6L873.3 626.4Q838 659 802.7 626.4L676.3 509.6Q641 477 676.3 444.4Z\" fill=\"none\" stroke=\"#fff\" stroke-width=\"1.2\" opacity=\".55\"/>\n <path d=\"M690 410 L800 300\" stroke=\"#fff\" stroke-width=\"5\" stroke-linecap=\"round\" opacity=\".7\" filter=\"url(#teBlur3)\"/>\n  <g clip-path=\"url(#teRimClip)\"><ellipse cx=\"838\" cy=\"672\" rx=\"200\" ry=\"55\" fill=\"#ffa24c\" opacity=\".5\" filter=\"url(#teBlur8)\"/></g>\n <path d=\"M622 477Q616 466 628 458L822 300Q838 287 854 300L1048 458Q1060 466 1054 477\" fill=\"none\" stroke=\"#fff\" stroke-width=\"5\" stroke-linecap=\"round\" opacity=\".85\" filter=\"url(#teBlur3)\"/>\n <path d=\"M628 496L822 656Q838 669 854 656L1048 496\" fill=\"none\" stroke=\"#ffb067\" stroke-width=\"7\" stroke-linecap=\"round\" opacity=\".7\" filter=\"url(#teBlur3)\"/>\n <g clip-path=\"url(#teFaceClip)\"><ellipse cx=\"760\" cy=\"370\" rx=\"190\" ry=\"120\" fill=\"url(#teGlare)\" opacity=\".35\"/>\n   </g>\n <path d=\"M799.9 321.4Q838 286 876.1 321.4L1005.9 441.6Q1044 477 1005.9 512.4L876.1 632.6Q838 668 799.9 632.6L670.1 512.4Q632 477 670.1 441.6Z\" fill=\"none\" stroke=\"#fff\" stroke-width=\"2.4\"/>\n <ellipse cx=\"838\" cy=\"725\" rx=\"150\" ry=\"22\" fill=\"#ff9a40\" opacity=\".55\" filter=\"url(#teBlur12)\"/>\n <g font-family=\"Montserrat,'DM Sans',Arial,sans-serif\" font-weight=\"700\" font-size=\"140\">\n  <text x=\"763\" y=\"482\" fill=\"url(#teS2)\">S</text>\n  <g transform=\"translate(833 0) scale(.8 1) translate(-833 0)\"><text x=\"833\" y=\"484\" fill=\"#a8460f\" opacity=\".3\">C</text><text x=\"831\" y=\"482\" fill=\"url(#teC2)\">C</text></g>\n </g>\n <g font-family=\"Montserrat,'DM Sans',Arial,sans-serif\" font-weight=\"700\" font-size=\"48\" fill=\"#3e0d2e\" text-anchor=\"middle\" letter-spacing=\"-1\">\n  <text x=\"838\" y=\"532\">Squared</text><text x=\"838\" y=\"577\">Creation</text>\n </g>\n</svg>";
  var TECH_BG = "<svg class=\"te-bg\" viewBox=\"0 0 1672 941\" preserveAspectRatio=\"none\" aria-hidden=\"true\">\n   <defs>\n    <linearGradient id=\"teW1\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"0\"><stop offset=\"0\" stop-color=\"#f7c9ae\"/><stop offset=\"1\" stop-color=\"#fde8dc\" stop-opacity=\"0\"/></linearGradient>\n    <linearGradient id=\"teW2\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"0\"><stop offset=\"0\" stop-color=\"#c28bc4\"/><stop offset=\".35\" stop-color=\"#f7a77a\"/><stop offset=\"1\" stop-color=\"#f6c9a8\" stop-opacity=\".2\"/></linearGradient>\n    <linearGradient id=\"teW3\" x1=\"1\" y1=\"0\" x2=\"0\" y2=\"0\"><stop offset=\"0\" stop-color=\"#f58a44\"/><stop offset=\"1\" stop-color=\"#fbd9c2\" stop-opacity=\"0\"/></linearGradient>\n    <radialGradient id=\"teGlow\" cx=\".5\" cy=\".5\" r=\".5\"><stop offset=\"0\" stop-color=\"#ffd2ad\" stop-opacity=\".85\"/><stop offset=\"1\" stop-color=\"#ffd2ad\" stop-opacity=\"0\"/></radialGradient>\n   </defs>\n   <path d=\"M0 0H330C250 25 120 50 0 120Z\" fill=\"url(#teW1)\" opacity=\".7\"/>\n   <path d=\"M1672 0H1400C1500 30 1600 70 1672 140Z\" fill=\"#f8cfb5\" opacity=\".55\"/>\n   <ellipse cx=\"838\" cy=\"690\" rx=\"330\" ry=\"120\" fill=\"url(#teGlow)\"/>\n   <path d=\"M0 900C220 870 420 915 640 915S1160 880 1672 915V941H0Z\" fill=\"url(#teW2)\" opacity=\".8\"/>\n   <path d=\"M1180 941C1350 880 1520 860 1672 840V941Z\" fill=\"url(#teW3)\" opacity=\".85\"/>\n   <path d=\"M0 916C300 880 600 935 900 915S1400 875 1672 900\" fill=\"none\" stroke=\"#fff\" stroke-width=\"1.2\" opacity=\".7\"/>\n  </svg>";
  var TECH_LINKS = "<svg class=\"te-links\" viewBox=\"0 0 1672 659\" aria-hidden=\"true\">\n   <defs><filter id=\"teDot\" x=\"-1\" y=\"-1\" width=\"3\" height=\"3\"><feGaussianBlur stdDeviation=\"3\"/></filter></defs>\n   <g fill=\"none\" stroke=\"#F58A3A\" stroke-width=\"2.4\" opacity=\".95\"><path d=\"M655 223C708 223 723 236 752 242\"/><path d=\"M602 397C646 397 658 392 682 390\"/><path d=\"M658 536C705 536 718 526 743 521\"/><path d=\"M1033 223C975 223 959 236 927 242\"/><path d=\"M1057 397C1023 397 1014 392 996 390\"/><path d=\"M1012 532C969 532 957 524 933 521\"/></g>\n   <g><circle cx=\"655\" cy=\"223\" r=\"9\" fill=\"#F79A55\" filter=\"url(#teDot)\" opacity=\".8\"/><circle cx=\"655\" cy=\"223\" r=\"7\" fill=\"#F47721\"/><circle cx=\"653\" cy=\"221\" r=\"2.6\" fill=\"#ffd9b5\"/><circle cx=\"602\" cy=\"397\" r=\"9\" fill=\"#F79A55\" filter=\"url(#teDot)\" opacity=\".8\"/><circle cx=\"602\" cy=\"397\" r=\"7\" fill=\"#F47721\"/><circle cx=\"600\" cy=\"395\" r=\"2.6\" fill=\"#ffd9b5\"/><circle cx=\"658\" cy=\"536\" r=\"9\" fill=\"#F79A55\" filter=\"url(#teDot)\" opacity=\".8\"/><circle cx=\"658\" cy=\"536\" r=\"7\" fill=\"#F47721\"/><circle cx=\"656\" cy=\"534\" r=\"2.6\" fill=\"#ffd9b5\"/><circle cx=\"1033\" cy=\"223\" r=\"9\" fill=\"#F79A55\" filter=\"url(#teDot)\" opacity=\".8\"/><circle cx=\"1033\" cy=\"223\" r=\"7\" fill=\"#F47721\"/><circle cx=\"1031\" cy=\"221\" r=\"2.6\" fill=\"#ffd9b5\"/><circle cx=\"1057\" cy=\"397\" r=\"9\" fill=\"#F79A55\" filter=\"url(#teDot)\" opacity=\".8\"/><circle cx=\"1057\" cy=\"397\" r=\"7\" fill=\"#F47721\"/><circle cx=\"1055\" cy=\"395\" r=\"2.6\" fill=\"#ffd9b5\"/><circle cx=\"1012\" cy=\"532\" r=\"9\" fill=\"#F79A55\" filter=\"url(#teDot)\" opacity=\".8\"/><circle cx=\"1012\" cy=\"532\" r=\"7\" fill=\"#F47721\"/><circle cx=\"1010\" cy=\"530\" r=\"2.6\" fill=\"#ffd9b5\"/></g>\n  </svg>";

  function homeTech(section) {
    if (!section || !(section.panels || []).length) return "";
    var panels = TECH_LAYOUT.map(function (lay, i) {
      var p = section.panels[i];
      if (!p) return "";
      var bx = lay.box[0], by = lay.box[1];
      var rows = lay.rows.map(function (r, ri) {
        var items = (p.rows || [])[ri] || [];
        return '<div class="te-row" style="left:' + (r[0] - bx) + "px;top:" + (r[1] - by) + "px;width:" + r[2] + "px;height:" + r[3] + 'px">' +
          items.map(function (it) {
            return '<div class="te-tile" style="flex:' + (+it.width || 1) + '"><i class="te-logo te-logo--' + esc(it.logo) + '" aria-hidden="true">' + (TECH_LOGOS[it.logo] || "") + "</i><span>" + esc(it.label) + "</span></div>";
          }).join("") + "</div>";
      }).join("");
      return '<article class="te-panel te-' + lay.cls + '" style="left:' + bx + "px;top:" + by + "px;width:" + lay.box[2] + "px;height:" + lay.box[3] + 'px">' +
        '<span class="te-badge" aria-hidden="true" style="left:' + (lay.badge[0] - bx - 55) + "px;top:" + (lay.badge[1] - by - 55) + 'px">' + (TECH_ICONS[p.icon] || "") + "</span>" +
        '<span class="te-div" aria-hidden="true" style="left:' + (lay.div - bx) + "px;top:" + (lay.head[1] - by - 14) + 'px"></span>' +
        '<h3 style="left:' + (lay.head[0] - bx) + "px;top:" + (lay.head[1] - by - 20) + 'px">' + esc(p.title) + "</h3>" + rows + "</article>";
    }).join("");
    var name = esc(section.centerName || "").replace(/\n/g, "<br>");
    return '<section class="tech-eco" aria-labelledby="te-title"><div class="te-stage"><div class="te-canvas">' + TECH_BG +
      '<h2 class="te-title" id="te-title">' + rich(section.title) + "</h2>" + TECH_LINKS +
      '<div class="te-center">' + TECH_SC + '<span class="te-sr">' + name.replace(/<br>/g, " ") + "</span></div>" +
      '<div class="te-grid">' + panels + "</div></div></div></section>";
  }

  function notice(message, isError) {
    return '<div class="notice' + (isError ? " error" : "") + '" role="' + (isError ? "alert" : "status") + '">' + esc(message) + "</div>";
  }

  window.SiteComponents = {
    esc: esc, rich: rich, link: link, image: image, button: button, brand: brand,
    header: header, footer: footer, heroSlider: heroSlider, subHero: subHero, sectionHeading: sectionHeading,
    serviceCard: serviceCard, homeAbout: homeAbout, homeServices: homeServices, homeWork: homeWork, homeTech: homeTech, homeJourney: homeJourney, homeBuild: homeBuild, homeWhy: homeWhy, homeDifferent: homeDifferent, homeTrust: homeTrust, homeFlow: homeFlow, homeFaq: homeFaq, aboutPage: aboutPage, servicesPage: servicesPage, processPage: processPage, contactPage: contactPage, serviceHero: serviceHero, serviceLanding: serviceLanding, serviceCanvas: serviceCanvas, otherServices: otherServices, plainCard: plainCard, faqItem: faqItem, processSteps: processSteps,
    cta: cta, notice: notice
  };
})();
