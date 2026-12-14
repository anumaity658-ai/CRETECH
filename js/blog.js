/*
 * Blog pages (/blog and /blog/<slug>).
 *
 * Content:
 *  - window.SITE_DATA.blogPage      texts of the page (banner, CTA, newsletter)
 *  - window.PAGE_DATA.blog          published posts from the admin panel (cards only, no dates)
 *  - window.PAGE_DATA.post          one article (its text already turned into safe HTML by the server)
 *
 * js/script.js calls SiteBlog.list / SiteBlog.post to render, then SiteBlog.init for the
 * topic filter, pagination and newsletter form.
 */
(function () {
  "use strict";

  var C = window.SiteComponents;
  var esc = C.esc, link = C.link, image = C.image;
  var PER_PAGE = 9;

  var ICON = {
    arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    left: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    right: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    mail: '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="5" y="10" width="38" height="28" rx="4" fill="none" stroke="currentColor" stroke-width="2.6"/><path d="M6 13l18 14 18-14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/></svg>',
    pen: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 40l4-12L32 8l8 8-20 20z M28 12l8 8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/></svg>',
    all: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/></svg>'
  };
  // topic icons (pills) and the four promise icons in the CTA box
  var TOPIC_ICON = {
    "website-development": '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    "app-development": '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="2.5" width="10" height="19" rx="2.2" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M11 18.5h2" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
    "ui-ux-design": '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l9 4.5-9 4.5-9-4.5z M3 12l9 4.5 9-4.5 M3 16.5l9 4.5 9-4.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/></svg>',
    "seo-marketing": '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20v-6M10 20V10M15 20v-8M20 20V5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    "business-growth": '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 3.5c3.5-.6 6.2-.3 7 .5.8.8 1.1 3.5.5 7l-6.5 6.5-7.5-7.5z M8.5 12.5L5 13l-2 3 4 1 M11.5 15.5L11 19l-3 2-1-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="15.5" cy="8.5" r="1.6" fill="currentColor"/></svg>'
  };
  var PROMISES = [
    { icon: '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="6" y="9" width="36" height="24" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.6"/><path d="M2 39h44" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>', strong: "Build", text: "Better Websites", href: "website-development-services" },
    { icon: '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="14" y="4" width="20" height="40" rx="4" fill="none" stroke="currentColor" stroke-width="2.6"/><path d="M21 37h6" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>', strong: "Create", text: "Powerful Apps", href: "app-development-services" },
    { icon: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 6l19 9-19 9-19-9z M5 23l19 9 19-9 M5 31l19 9 19-9" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/></svg>', strong: "Design", text: "User Experiences", href: "ui-ux-design-services" },
    { icon: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 42V28M18 42V20M28 42V24M38 42V10" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg>', strong: "Grow", text: "Your Business", href: "seo-services" }
  ];

  function texts(data) {
    return data.blogPage || {};
  }

  function postHref(p) {
    return "blog/" + encodeURIComponent(p.slug);
  }

  function badge(p) {
    return p.categoryLabel ? '<span class="bl-badge">' + esc(p.categoryLabel) + "</span>" : "";
  }

  function picture(p, cls, sizes, eager) {
    if (!p.image) return '<span class="' + cls + ' bl-noimg" aria-hidden="true">' + ICON.pen + "</span>";
    return '<img class="' + cls + '" src="' + esc(image(p.image, 900)) + '" alt="' + esc(p.imageAlt || p.title) + '"' +
      (eager ? ' fetchpriority="high"' : ' loading="lazy"') + ' decoding="async" sizes="' + sizes + '">';
  }

  /* ---------- Parts ---------- */

  function hero(t) {
    var h = t.hero || {};
    return '<section class="bl-hero">' +
      (h.image ? '<img class="bl-hero-img" src="' + esc(image(h.image, 1900)) + '" alt="' + esc(h.imageAlt || "") + '" fetchpriority="high" decoding="async">' : "") +
      '<div class="bl-hero-in">' +
      (h.eyebrow ? '<p class="bl-eyebrow">' + esc(h.eyebrow) + "</p>" : "") +
      '<h1 class="bl-hero-title">' + esc(h.title) + (h.script ? ' <span class="bl-script">' + esc(h.script) + "</span>" : "") + "</h1>" +
      (h.text ? '<p class="bl-hero-text">' + esc(h.text) + "</p>" : "") +
      "</div></section>";
  }

  function topics(t, cats, active) {
    var pills = [{ key: "", label: t.allLabel || "All Posts" }].concat(cats || []).map(function (c) {
      var on = c.key === active;
      return '<a class="bl-pill' + (on ? " on" : "") + '" href="blog' + (c.key ? "?topic=" + encodeURIComponent(c.key) : "") + '" data-topic="' + esc(c.key) + '"' + (on ? ' aria-current="true"' : "") + ">" +
        (c.key ? TOPIC_ICON[c.key] || "" : ICON.all) + "<span>" + esc(c.label) + "</span></a>";
    }).join("");
    return '<nav class="bl-topics" aria-label="Blog topics"><p class="bl-topics-label">' + esc(t.topicsLabel || "Explore by Topic:") + '</p><div class="bl-pills">' + pills + "</div></nav>";
  }

  function featured(t, p) {
    return '<article class="bl-feat">' +
      '<a class="bl-feat-media" href="' + postHref(p) + '" tabindex="-1" aria-hidden="true">' + picture(p, "bl-feat-img", "(max-width: 900px) 100vw, 62vw", true) + "</a>" +
      '<div class="bl-feat-body">' + badge(p) +
      '<h2 class="bl-feat-title"><a href="' + postHref(p) + '">' + esc(p.title) + "</a></h2>" +
      (p.excerpt ? '<p class="bl-feat-text">' + esc(p.excerpt) + "</p>" : "") +
      '<a class="bl-btn bl-btn-light" href="' + postHref(p) + '">' + esc(t.readFull || "Read Full Article") + " " + ICON.arrow + "</a>" +
      "</div></article>";
  }

  function recentItem(p) {
    return '<li><a class="bl-recent-item" href="' + postHref(p) + '">' +
      '<span class="bl-recent-thumb">' + picture(p, "bl-recent-img", "160px") + "</span>" +
      '<span class="bl-recent-txt">' + badge(p) + '<span class="bl-recent-title">' + esc(p.title) + "</span></span></a></li>";
  }

  function card(t, p) {
    return '<article class="bl-card">' +
      '<a class="bl-card-media" href="' + postHref(p) + '" tabindex="-1" aria-hidden="true">' + picture(p, "bl-card-img", "(max-width: 600px) 100vw, (max-width: 1100px) 50vw, 33vw") + "</a>" +
      '<div class="bl-card-body">' + badge(p) +
      '<h3 class="bl-card-title"><a href="' + postHref(p) + '">' + esc(p.title) + "</a></h3>" +
      (p.excerpt ? '<p class="bl-card-text">' + esc(p.excerpt) + "</p>" : "") +
      '<a class="bl-more" href="' + postHref(p) + '">' + esc(t.readMore || "Read More") + " " + ICON.arrow + "</a>" +
      "</div></article>";
  }

  function heading(text, extra) {
    return '<div class="bl-head"><h2 class="bl-h2">' + esc(text) + "</h2>" + (extra || "") + "</div>";
  }

  function pagination(page, pages) {
    if (pages < 2) return "";
    var out = [];
    out.push('<button type="button" class="bl-pg bl-pg-arrow" data-page="' + (page - 1) + '"' + (page === 1 ? " disabled" : "") + ' aria-label="Previous page">' + ICON.left + "<span>Previous</span></button>");
    for (var i = 1; i <= pages; i++) {
      // long lists: first, last and the pages around the current one
      if (pages > 7 && i !== 1 && i !== pages && Math.abs(i - page) > 1) {
        if (out[out.length - 1].indexOf("bl-pg-gap") === -1) out.push('<span class="bl-pg-gap" aria-hidden="true">…</span>');
        continue;
      }
      out.push('<button type="button" class="bl-pg' + (i === page ? " on" : "") + '" data-page="' + i + '"' + (i === page ? ' aria-current="page"' : "") + ' aria-label="Page ' + i + '">' + i + "</button>");
    }
    out.push('<button type="button" class="bl-pg bl-pg-arrow" data-page="' + (page + 1) + '"' + (page === pages ? " disabled" : "") + ' aria-label="Next page"><span>Next</span>' + ICON.right + "</button>");
    return '<nav class="bl-pages" aria-label="Blog pages">' + out.join("") + "</nav>";
  }

  function promo(t) {
    var p = t.promo || {};
    var items = PROMISES.map(function (x) {
      return '<a class="bl-promise" href="' + link(x.href) + '"><span class="bl-promise-ic">' + x.icon + "</span><b>" + esc(x.strong) + "</b><span>" + esc(x.text) + "</span></a>";
    }).join("");
    return '<section class="bl-promo"><div class="bl-promo-in">' +
      '<div class="bl-promo-copy"><h2 class="bl-promo-title">' + esc(p.title) + (p.script ? ' <span class="bl-script">' + esc(p.script) + "</span>" : "") + "</h2>" +
      (p.text ? "<p>" + esc(p.text) + "</p>" : "") +
      (p.button ? '<a class="bl-btn" href="' + link(p.button.href) + '">' + esc(p.button.label) + " " + ICON.arrow + "</a>" : "") + "</div>" +
      '<div class="bl-promises">' + items + "</div></div></section>";
  }

  function newsletter(t, token) {
    var n = t.newsletter || {};
    var state = new URLSearchParams(window.location.search).get("newsletter");
    var notes = {
      confirmed: ["ok", "Thank you! Your subscription is confirmed."],
      unsubscribed: ["ok", "You have been unsubscribed. You will not receive any more emails from us."],
      invalid: ["error", "This link is not valid any more. Please subscribe again."]
    };
    var note = notes[state];
    return '<section class="bl-news" id="newsletter"><div class="bl-news-in">' +
      '<span class="bl-news-ic">' + ICON.mail + "</span>" +
      '<div class="bl-news-copy"><h2>' + esc(n.title) + "</h2><p>" + esc(n.text) + "</p></div>" +
      '<form class="bl-news-form" action="admin/public.php?action=subscribe" method="post" novalidate>' +
      '<input type="hidden" name="token" value="' + esc(token || "") + '">' +
      '<div class="bl-hp" aria-hidden="true"><label>Leave empty<input type="text" name="sc_hp" tabindex="-1" autocomplete="off"></label></div>' +
      '<div class="bl-news-row"><label class="bl-news-field"><span class="sr-only">Email address</span>' + ICON.mail +
      '<input type="email" name="email" required maxlength="150" autocomplete="email" inputmode="email" placeholder="' + esc(n.placeholder || "Enter your email address") + '"></label>' +
      '<button class="bl-btn" type="submit"><span class="bl-btn-label">' + esc(n.button || "Subscribe") + "</span> " + ICON.arrow + "</button></div>" +
      '<p class="bl-news-msg' + (note ? " " + note[0] : "") + '" role="status" aria-live="polite">' + (note ? esc(note[1]) : esc(n.note || "")) + "</p>" +
      "</form></div></section>";
  }

  /* ---------- Listing: which posts go where ---------- */

  function layout(blog, topic, page) {
    var posts = blog.posts || [];
    var inTopic = topic ? posts.filter(function (p) { return p.category === topic; }) : posts;
    var feat = null, recent = [], grid = inTopic;
    // "All Posts", first page: featured post + recent list on top, the rest in the grid
    if (!topic && page === 1 && posts.length) {
      feat = blog.featured || posts[0];
      recent = posts.filter(function (p) { return p.slug !== feat.slug; }).slice(0, 3);
      var shown = [feat.slug].concat(recent.map(function (p) { return p.slug; }));
      grid = posts.filter(function (p) { return shown.indexOf(p.slug) === -1; });
    } else if (!topic && posts.length) {
      // later pages: everything after the four shown on page 1
      var first = blog.featured || posts[0];
      var top = [first.slug].concat(posts.filter(function (p) { return p.slug !== first.slug; }).slice(0, 3).map(function (p) { return p.slug; }));
      grid = posts.filter(function (p) { return top.indexOf(p.slug) === -1; });
    }
    var pages = Math.max(1, Math.ceil(grid.length / PER_PAGE));
    var at = Math.min(Math.max(1, page), pages);
    return { feat: feat, recent: recent, grid: grid.slice((at - 1) * PER_PAGE, at * PER_PAGE), page: at, pages: pages, total: inTopic.length, any: posts.length > 0 };
  }

  function listBody(t, blog, topic, page) {
    var L = layout(blog, topic, page);
    if (!L.any) {
      return '<div class="bl-empty"><span class="bl-empty-ic">' + ICON.pen + "</span><h2>" + esc((t.empty || {}).title) + "</h2><p>" + esc((t.empty || {}).text) + "</p>" +
        '<a class="bl-btn" href="blog#newsletter">' + esc((t.newsletter || {}).button || "Subscribe") + " " + ICON.arrow + "</a></div>";
    }
    var html = "";
    if (L.feat) {
      html += '<div class="bl-top">' + featured(t, L.feat) +
        (L.recent.length ? '<aside class="bl-recent">' + heading(t.recentTitle || "Recent Articles", '<a class="bl-viewall" href="blog#all-posts" data-viewall>View All Posts ' + ICON.arrow + "</a>") +
          '<ul class="bl-recent-list">' + L.recent.map(recentItem).join("") + "</ul></aside>" : "") + "</div>";
    }
    if (L.grid.length) {
      html += '<section class="bl-grid-wrap" id="all-posts">' + heading(t.moreTitle || "More Blogs for You") +
        '<div class="bl-grid">' + L.grid.map(function (p) { return card(t, p); }).join("") + "</div>" + pagination(L.page, L.pages) + "</section>";
    } else if (topic) {
      html += '<section class="bl-grid-wrap" id="all-posts"><p class="bl-empty-topic">' + esc(t.emptyCategory || "No articles in this topic yet.") + "</p></section>";
    }
    return html;
  }

  function readState() {
    var q = new URLSearchParams(window.location.search);
    return { topic: q.get("topic") || "", page: Math.max(1, parseInt(q.get("page"), 10) || 1) };
  }

  /* ---------- Public: render ---------- */

  function list(data, pageData) {
    var t = texts(data), blog = pageData.blog || { posts: [] };
    var s = readState();
    var cats = blog.categories || [];
    if (!cats.some(function (c) { return c.key === s.topic; })) s.topic = "";
    return '<div class="bl-page">' + hero(t) +
      '<div class="bl-wrap">' + topics(t, cats, s.topic) + '<div class="bl-list" data-bl-list>' + listBody(t, blog, s.topic, s.page) + "</div></div>" +
      promo(t) + newsletter(t, pageData.newsletterToken) + "</div>";
  }

  function post(data, pageData) {
    var t = texts(data), p = pageData.post;
    if (!p) return "";
    var related = (p.related || []).length
      ? '<section class="bl-related">' + heading(t.relatedTitle || "You May Also Like") + '<div class="bl-grid">' + p.related.map(function (r) { return card(t, r); }).join("") + "</div></section>"
      : "";
    return '<div class="bl-page bl-article-page">' +
      '<header class="bl-art-head"><div class="bl-art-head-in">' +
      '<nav class="bl-crumbs" aria-label="Breadcrumb"><a href="./">Home</a><span aria-hidden="true">/</span><a href="blog">Blog</a>' +
      (p.categoryLabel ? '<span aria-hidden="true">/</span><a href="blog?topic=' + encodeURIComponent(p.category) + '">' + esc(p.categoryLabel) + "</a>" : "") + "</nav>" +
      badge(p) + '<h1 class="bl-art-title">' + esc(p.title) + "</h1>" +
      (p.excerpt ? '<p class="bl-art-lead">' + esc(p.excerpt) + "</p>" : "") + "</div></header>" +
      (p.image ? '<figure class="bl-art-figure">' + picture(p, "bl-art-img", "(max-width: 1100px) 100vw, 1040px", true) + "</figure>" : "") +
      '<article class="bl-art-body">' + (p.html || "") + "</article>" +
      '<div class="bl-art-foot"><a class="bl-back" href="blog">' + ICON.left + " " + esc(t.backLabel || "Back to Blog") + "</a></div>" +
      '<div class="bl-wrap">' + related + "</div>" +
      promo(t) + newsletter(t, pageData.newsletterToken) + "</div>";
  }

  /* ---------- Public: behaviour ---------- */

  function init(data, pageData) {
    var t = texts(data);
    var box = document.querySelector("[data-bl-list]");

    // topic filter and page numbers: change the list in place, keep the address shareable
    function go(topic, page, scroll) {
      var q = new URLSearchParams(window.location.search);
      if (topic) q.set("topic", topic); else q.delete("topic");
      if (page > 1) q.set("page", String(page)); else q.delete("page");
      q.delete("newsletter");
      var qs = q.toString();
      history.pushState(null, "", window.location.pathname + (qs ? "?" + qs : ""));
      render(scroll);
    }
    function render(scroll) {
      if (!box) return;
      var s = readState();
      box.innerHTML = listBody(t, pageData.blog || { posts: [] }, s.topic, s.page);
      document.querySelectorAll(".bl-pill").forEach(function (a) {
        var on = a.getAttribute("data-topic") === s.topic;
        a.classList.toggle("on", on);
        if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
      });
      if (scroll) {
        var target = scroll === "grid" ? document.getElementById("all-posts") : document.querySelector(".bl-topics");
        if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
    if (box) {
      document.addEventListener("click", function (e) {
        var pill = e.target.closest(".bl-pill");
        if (pill) {
          e.preventDefault();
          go(pill.getAttribute("data-topic") || "", 1, "topics");
          pill.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
          return;
        }
        var pg = e.target.closest(".bl-pg");
        if (pg && !pg.disabled) {
          go(readState().topic, parseInt(pg.getAttribute("data-page"), 10) || 1, "grid");
          return;
        }
        if (e.target.closest("[data-viewall]")) {
          var grid = document.getElementById("all-posts");
          if (grid) { e.preventDefault(); grid.scrollIntoView({ behavior: "smooth", block: "start" }); }
        }
      });
      window.addEventListener("popstate", function () { render(false); });
    }

    // newsletter: sent to the server; success is shown only when the server says so
    document.querySelectorAll(".bl-news-form").forEach(function (form) {
      var msg = form.querySelector(".bl-news-msg");
      var btn = form.querySelector('button[type="submit"]');
      var label = btn.querySelector(".bl-btn-label");
      var idle = label.textContent;
      function say(text, kind) {
        msg.textContent = text;
        msg.className = "bl-news-msg" + (kind ? " " + kind : "");
      }
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var email = form.email.value.trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
          say("Please enter a valid email address.", "error");
          form.email.focus();
          return;
        }
        btn.disabled = true;
        form.classList.add("busy");
        label.textContent = "Sending…";
        say("", "");
        fetch(form.getAttribute("action"), {
          method: "POST",
          headers: { Accept: "application/json" },
          body: new FormData(form),
          credentials: "same-origin"
        }).then(function (r) {
          return r.json().catch(function () { return { ok: false }; });
        }).then(function (res) {
          if (res && res.ok) {
            say(res.message || "Please check your inbox to confirm.", "ok");
            if (!res.already) form.email.value = "";
          } else {
            say((res && res.message) || "Something went wrong. Please try again.", "error");
          }
        }).catch(function () {
          say("Could not connect. Please check your internet and try again.", "error");
        }).then(function () {
          btn.disabled = false;
          form.classList.remove("busy");
          label.textContent = idle;
        });
      });
    });

    // a confirm / unsubscribe link from the email lands here: show its message at the form
    if (/[?&]newsletter=/.test(window.location.search)) {
      var nl = document.getElementById("newsletter");
      if (nl) setTimeout(function () { nl.scrollIntoView({ behavior: "smooth", block: "center" }); }, 300);
    }
  }

  window.SiteBlog = { list: list, post: post, init: init };
})();
