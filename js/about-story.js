// Homepage About block: "Live Work" animation on the illustration (assets/images/about-home/about-visual.jpg, 790 x 610).
// A Energy Core: the Squared Creation cube glows, a light runs round the orbit and lights each service card.
// B Live Work: code types, SEO search types, the growth line draws, ad bars rise, social icons get +1, the big arrow fills.
// C Data Flow: light pulses travel from the cube out to every service card, cards flash, the picture tilts in 3D with the mouse.
(function () {
  var V = "D";
  var box = document.querySelector(".hab-visual"), img = box && box.querySelector("img");
  if (!img) return;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches, DPR = Math.min(devicePixelRatio || 1, 1.6);
  box.style.position = "relative";
  var c = document.createElement("canvas"); c.className = "abx-canvas"; box.appendChild(c);
  var g = c.getContext("2d");
  var R = function (x1, y1, x2, y2) { return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 }; };
  var P = {
    core: [405, 320], coreBox: R(298, 212, 512, 430),
    cards: [R(322, 30, 482, 128), R(543, 42, 697, 190), R(570, 190, 717, 282), R(550, 296, 676, 402), R(228, 426, 360, 526), R(123, 322, 262, 452), R(140, 112, 335, 272)],
    code: R(176, 160, 318, 262), search: R(345, 92, 458, 108), mag: [446, 70, 16],
    chart: [[570, 150], [600, 128], [628, 120], [655, 92], [672, 60]], adBars: [[608, 270, 20, 46], [632, 270, 20, 58], [656, 270, 20, 72]],
    icons: [[592, 330], [640, 328], [592, 376], [640, 374]], bars: R(440, 418, 592, 538),
    arrow: [[470, 528], [540, 515], [610, 488], [670, 450], [715, 410], [745, 360]],
    orbit: { x: 420, y: 300, rx: 350, ry: 118, rot: -.06 }
  };
  var ease = function (x) { x = Math.max(0, Math.min(1, x)); return 1 - Math.pow(1 - x, 3); };
  var glow = function (x, y, r, col, a) { var gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, "rgba(255,255,255," + a + ")"); gr.addColorStop(.3, "rgba(" + col + "," + a * .85 + ")"); gr.addColorStop(1, "rgba(" + col + ",0)"); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill(); };
  var rr = function (b, r) { g.beginPath(); g.roundRect(b.x, b.y, b.w, b.h, r); };
  var lit = function (b, k) { if (k <= 0) return; g.save(); rr(b, 14); g.fillStyle = "rgba(255,240,222," + .25 * k + ")"; g.fill(); g.shadowColor = "rgba(255,140,40,1)"; g.shadowBlur = 26; g.lineWidth = 3; g.strokeStyle = "rgba(255,150,50," + .95 * k + ")"; g.stroke(); g.restore(); };
  var badge = function (x, y, a) { g.save(); g.globalAlpha = a; g.fillStyle = "#f47721"; g.shadowColor = "rgba(244,119,33,.8)"; g.shadowBlur = 6; g.beginPath(); g.roundRect(x - 12, y - 8, 24, 16, 8); g.fill(); g.shadowBlur = 0; g.fillStyle = "#fff"; g.font = "800 11px Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("+1", x, y + .5); g.restore(); };
  var pathAt = function (pts, q) { var L = [], tot = 0; for (var i = 1; i < pts.length; i++) { var l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); L.push(l); tot += l; }
    var d = q * tot; for (var j = 0; j < L.length; j++) { if (d <= L[j]) { var f = d / L[j]; return [pts[j][0] + (pts[j + 1][0] - pts[j][0]) * f, pts[j][1] + (pts[j + 1][1] - pts[j][1]) * f]; } d -= L[j]; } return pts[pts.length - 1]; };
  var centre = function (b) { return [b.x + b.w / 2, b.y + b.h / 2]; };
  var orbitPt = function (a) { var o = P.orbit, x = o.rx * Math.cos(a), y = o.ry * Math.sin(a); return [o.x + x * Math.cos(o.rot) - y * Math.sin(o.rot), o.y + x * Math.sin(o.rot) + y * Math.cos(o.rot)]; };
  var corePulse = function (t, k) { var p = .5 + .5 * Math.sin(t / 500); glow(P.core[0], P.core[1], (120 + 30 * p) * k, "255,170,70", (.28 + .2 * p) * k); };

  /* A: Energy Core */
  var A = function (t) {
    corePulse(t, 1);
    var a = t / 1100;
    P.cards.forEach(function (b) {
      var cc = centre(b), ca = Math.atan2((cc[1] - P.orbit.y) / P.orbit.ry, (cc[0] - P.orbit.x) / P.orbit.rx);
      var d = Math.abs(Math.atan2(Math.sin(a - ca), Math.cos(a - ca))); lit(b, Math.max(0, 1 - d / .55));
    });
    for (var i = 16; i >= 0; i--) { var p = orbitPt(a - i * .045); glow(p[0], p[1], (i ? 12 : 26) * (1 - i / 20), "255,170,60", i ? .55 * (1 - i / 17) : 1); }
  };

  /* B: Live Work */
  var CODE = ["<div class='site'>", "  <h1>Hello</h1>", "  <nav>...</nav>", "  seo: true", "  speed: 100", "</div>", "// live ✓"];
  var CC = ["#ffd27a", "#9cdcfe", "#9cdcfe", "#b8e986", "#ff9d5c", "#ffd27a", "#7fe0a6"];
  var B = function (t) {
    var T = t % 9000;
    // code panel
    var cb = P.code, typed = Math.floor(T / 45), left = typed, lh = cb.h / CODE.length;
    g.save(); rr(cb, 6); g.fillStyle = "rgba(34,20,46,.92)"; g.fill(); g.clip(); g.font = "600 " + (lh * .62) + "px Consolas, monospace"; g.textBaseline = "middle";
    var cx = cb.x + 6, cy = cb.y + lh / 2;
    for (var i = 0; i < CODE.length && left > 0; i++) { var s = CODE[i].slice(0, left); left -= CODE[i].length; g.fillStyle = CC[i]; g.shadowColor = CC[i]; g.shadowBlur = 5; g.fillText(s, cb.x + 6, cb.y + lh * (i + .5)); cx = cb.x + 6 + g.measureText(s).width; cy = cb.y + lh * (i + .5); }
    if (Math.floor(t / 400) % 2) { g.fillStyle = "#ffb070"; g.fillRect(cx + 1, cy - lh * .3, lh * .3, lh * .6); }
    g.restore();
    // SEO search box types
    var q = "squared creation", n = Math.max(0, Math.min(q.length, Math.floor((T - 600) / 110)));
    g.save(); rr(P.search, 4); g.fillStyle = "rgba(255,255,255,.95)"; g.fill(); g.fillStyle = "#5a2a1a"; g.font = "600 11px Arial"; g.textBaseline = "middle"; g.fillText(q.slice(0, n), P.search.x + 5, P.search.y + P.search.h / 2 + .5); g.restore();
    if (n >= q.length) { var ga = t / 400; g.save(); g.beginPath(); g.arc(P.mag[0], P.mag[1], P.mag[2], ga, ga + 1.4); g.lineWidth = 3.5; g.lineCap = "round"; g.strokeStyle = "#fff"; g.shadowColor = "#fff"; g.shadowBlur = 10; g.stroke(); g.restore(); }
    // growth line draws
    var gq = ease((T - 900) / 1400), pts = P.chart;
    if (gq > 0) { g.save(); g.lineWidth = 4; g.lineCap = "round"; g.strokeStyle = "rgba(255,200,90,.95)"; g.shadowColor = "rgba(255,140,30,1)"; g.shadowBlur = 12; g.beginPath(); for (var k = 0; k <= 30 * gq; k++) { var p = pathAt(pts, k / 30); if (k) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); } g.stroke(); g.restore(); var hp = pathAt(pts, gq); glow(hp[0], hp[1], 16, "255,190,80", 1); }
    // ad bars glow upward
    P.adBars.forEach(function (b, i) { var k = ease((T - 1800 - i * 250) / 500); if (k <= 0) return; var h = b[3] * k; g.save(); g.globalCompositeOperation = "lighter"; var lg = g.createLinearGradient(0, b[1] - h, 0, b[1]); lg.addColorStop(0, "rgba(255,220,150,.75)"); lg.addColorStop(1, "rgba(255,150,60,.1)"); g.fillStyle = lg; g.fillRect(b[0], b[1] - h, b[2], h); g.restore(); });
    // social +1
    P.icons.forEach(function (ic, i) { var k = ((T - 2600) / 700 - i * .6); if (k < 0 || k > 1.6) return; var u = Math.min(1, k); badge(ic[0] + 14, ic[1] - 14 - u * 16, k < 1 ? 1 : 1 - (k - 1) / .6); });
    // the big arrow fills with light, then a burst
    var aq = ease((T - 4200) / 1300);
    if (aq > 0) { g.save(); g.lineWidth = 9; g.lineCap = "round"; g.strokeStyle = "rgba(255,214,120,.9)"; g.shadowColor = "rgba(255,150,40,1)"; g.shadowBlur = 18; g.beginPath(); for (var m = 0; m <= 40 * aq; m++) { var pp = pathAt(P.arrow, m / 40); if (m) g.lineTo(pp[0], pp[1]); else g.moveTo(pp[0], pp[1]); } g.stroke(); g.restore(); }
    if (aq >= 1) { corePulse(t, .8); var tip = P.arrow[P.arrow.length - 1], bq = ((T - 5500) % 1200) / 1200; glow(tip[0], tip[1], 30 + 30 * bq, "255,190,80", 1 - bq); }
  };

  /* C: Data Flow */
  var C = function (t) {
    corePulse(t, 1.1);
    P.cards.forEach(function (b, i) {
      var to = centre(b), from = P.core, q = ((t / 1600) + i / P.cards.length) % 1, mx = (from[0] + to[0]) / 2, my = (from[1] + to[1]) / 2 - 40;
      g.save(); g.strokeStyle = "rgba(255,160,70,.28)"; g.lineWidth = 1.5; g.setLineDash([3, 6]); g.beginPath(); g.moveTo(from[0], from[1]); g.quadraticCurveTo(mx, my, to[0], to[1]); g.stroke(); g.restore();
      var x = (1 - q) * (1 - q) * from[0] + 2 * (1 - q) * q * mx + q * q * to[0], y = (1 - q) * (1 - q) * from[1] + 2 * (1 - q) * q * my + q * q * to[1];
      glow(x, y, 11, "255,180,70", Math.sin(q * Math.PI) * .95 + .05);
      lit(b, q > .85 ? (1 - (q - .85) / .15) : 0);
    });
  };

  /* D: Live Work (realistic) - like a real dashboard: editor scrolls, ranking climbs, numbers count up, pen draws */
  var LINES = [["const", "site", " = build({"], ["  pages:", "12", ","], ["  speed:", "'98/100'", ","], ["  mobile:", "true", ","], ["  seo:", "'on-page'", ","], ["});"], ["deploy", "(site)", ";"], ["// launched \u2713"],
    ["track", "(leads)", ";"], ["optimize", "(ads)", ";"], ["publish", "(posts)", ";"], ["report", "(month)", ";"]];
  var LC = ["#ff9d5c", "#9cdcfe", "#e9e3f2"];
  var pill = function (x, y, txt, a, big) {
    if (a <= 0) return; var fs = big ? 22 : 19; g.save(); g.globalAlpha = a; g.font = "800 " + fs + "px 'DM Sans', Arial, sans-serif";
    var w = g.measureText(txt).width + 22, h = fs + 12; g.shadowColor = "rgba(150,70,20,.3)"; g.shadowBlur = 10; g.fillStyle = "rgba(255,255,255,.97)";
    g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.fill(); g.shadowBlur = 0; g.fillStyle = "#e8590c"; g.textBaseline = "middle"; g.fillText(txt, x + 11, y + h / 2 + 1); g.restore();
  };
  var D = function (t) {
    var T = t % 11000, fade = T > 10300 ? 1 - (T - 10300) / 700 : 1;
    g.globalAlpha = 1;
    // code editor: line numbers, lines keep coming and the view scrolls like a real editor
    var cb = { x: 0, y: 0, w: 168, h: 92 }, lh = cb.h / 6.2, done = T / 520, first = Math.max(0, Math.floor(done) - 5), off = done > 6 ? (done % 1) * lh : 0;
    g.save(); g.translate(163, 167); g.transform(1, .205, 0, 1, 0, 0); g.beginPath(); g.rect(0, 0, cb.w, cb.h); g.clip();
    g.font = "800 " + (lh * .66) + "px Consolas, monospace"; g.lineWidth = .7; g.lineJoin = "round"; g.textBaseline = "middle"; g.shadowColor = "rgba(20,8,30,.9)"; g.shadowBlur = 4;
    for (var i = first; i < Math.min(LINES.length * 3, Math.ceil(done) + 1); i++) {
      var L = LINES[i % LINES.length], y = cb.y + lh * (i - first + .6) - off, x = cb.x + 26, part = i < Math.floor(done) ? 1 : done % 1;
      g.fillStyle = "rgba(255,255,255,.3)"; g.fillText(String(i + 1), cb.x + 5, y);
      var full = L.join(""), shown = Math.floor(full.length * part), left = shown;
      L.forEach(function (s, k) { var p = s.slice(0, Math.max(0, left)); left -= s.length; g.fillStyle = g.strokeStyle = L.length === 1 ? "#7fe0a6" : LC[k % 3]; g.strokeText(p, x, y); g.fillText(p, x, y); x += g.measureText(p).width; });
      if (part < 1 && Math.floor(t / 350) % 2) { g.fillStyle = "#ffb070"; g.fillRect(x + 1, y - lh * .3, 2, lh * .6); }
    }
    g.restore();
    // SEO: search typed, then the ranking climbs from #9 to #1
    var q = "web design agency", n = Math.max(0, Math.min(q.length, Math.floor((T - 300) / 90)));
    g.save(); rr(P.search, 4); g.fillStyle = "rgba(255,255,255,.96)"; g.fill(); g.fillStyle = "#4a2418"; g.font = "600 12px Arial"; g.textBaseline = "middle"; g.fillText(q.slice(0, n), P.search.x + 5, P.search.y + P.search.h / 2 + .5); g.restore();
    var rank = Math.max(1, 9 - Math.floor(Math.max(0, T - 2000) / 260)); pill(352, 134, "Google Rank #" + rank, ease((T - 1800) / 400) * fade, rank === 1);
    // growth chart: line draws and the % counts up
    var gq = ease((T - 1200) / 2200), pts = P.chart;
    if (gq > 0) { g.save(); g.globalAlpha = fade; g.lineWidth = 4; g.lineCap = "round"; g.strokeStyle = "rgba(255,196,90,.95)"; g.shadowColor = "rgba(255,140,30,.9)"; g.shadowBlur = 10; g.beginPath(); for (var k = 0; k <= 30 * gq; k++) { var p = pathAt(pts, k / 30); if (k) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); } g.stroke(); g.restore(); }
    pill(548, 196 - 40, "Traffic +" + Math.round(148 * gq) + "%", ease((T - 1200) / 400) * fade);
    // ads: bars rise, click rate counts
    var aq = ease((T - 3000) / 1500);
    P.adBars.forEach(function (b, i) { var h = b[3] * ease((T - 3000 - i * 200) / 900); if (h <= 0) return; g.save(); g.globalAlpha = fade; g.globalCompositeOperation = "lighter"; var lg = g.createLinearGradient(0, b[1] - h, 0, b[1]); lg.addColorStop(0, "rgba(255,220,150,.7)"); lg.addColorStop(1, "rgba(255,150,60,.08)"); g.fillStyle = lg; g.fillRect(b[0], b[1] - h, b[2], h); g.restore(); });
    pill(610, 236, "Clicks " + (aq * 6.8).toFixed(1) + "%", ease((T - 3000) / 400) * fade);
    // social: followers count up
    var fq = ease((T - 4400) / 2600); pill(556, 404, (12 + 1.4 * fq).toFixed(1) + "k followers", ease((T - 4400) / 400) * fade);
    // design: the pen draws a curve with anchor points
    var dq = ease((T - 5200) / 1800); if (dq > 0) {
      var a0 = [140, 420], c1 = [160, 330], c2 = [240, 350], a1 = [250, 345];
      g.save(); g.globalAlpha = fade; g.lineWidth = 3; g.strokeStyle = "#f36a12"; g.shadowColor = "rgba(243,106,18,.7)"; g.shadowBlur = 8; g.beginPath(); g.moveTo(a0[0], a0[1]);
      for (var s = 1; s <= 40 * dq; s++) { var u = s / 40, mu = 1 - u; g.lineTo(mu * mu * mu * a0[0] + 3 * mu * mu * u * c1[0] + 3 * mu * u * u * c2[0] + u * u * u * a1[0], mu * mu * mu * a0[1] + 3 * mu * mu * u * c1[1] + 3 * mu * u * u * c2[1] + u * u * u * a1[1]); }
      g.stroke(); g.shadowBlur = 0; g.fillStyle = "#fff"; g.strokeStyle = "#f36a12"; g.lineWidth = 2; [a0].concat(dq >= 1 ? [a1] : []).forEach(function (p) { g.beginPath(); g.rect(p[0] - 4, p[1] - 4, 8, 8); g.fill(); g.stroke(); }); g.restore();
    }
    // image card: loads with a shimmer, then shows "Ready"
    var iq = (T - 6400) / 1400; if (iq > 0 && iq < 1) { var b = P.cards[4]; g.save(); rr(b, 14); g.clip(); var sx = b.x - 60 + (b.w + 120) * iq, sg = g.createLinearGradient(sx - 40, 0, sx + 40, 0); sg.addColorStop(0, "rgba(255,255,255,0)"); sg.addColorStop(.5, "rgba(255,255,255,.75)"); sg.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = sg; g.fillRect(b.x, b.y, b.w, b.h); g.restore(); }
    pill(232, 530, "Design \u2713 Ready", ease((T - 7800) / 400) * fade);
    // result: the cube glows when everything is done
    if (T > 8200) corePulse(t, ease((T - 8200) / 800) * fade);
  };
  var scene = V === "D" ? D : V === "B" ? B : V === "C" ? C : A;
  if (V === "C" && !matchMedia("(hover: none)").matches) { // 3D tilt with the mouse
    box.style.perspective = "900px"; img.style.transition = c.style.transition = "transform .3s ease-out";
    box.addEventListener("pointermove", function (e) { var r = box.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5, tr = "rotateY(" + x * 12 + "deg) rotateX(" + -y * 10 + "deg) scale(1.03)"; img.style.transform = c.style.transform = tr; });
    box.addEventListener("pointerleave", function () { img.style.transform = c.style.transform = ""; });
  }
  var vis = true; new IntersectionObserver(function (e) { vis = e[0].isIntersecting; }).observe(box);
  var t0 = performance.now(), lastBox = "";
  var frame = function (now) {
    if (vis && !document.hidden && img.clientWidth) {
      var w = img.clientWidth, h = img.clientHeight;
      if (c.width !== Math.round(w * DPR) || c.height !== Math.round(h * DPR)) { c.width = Math.round(w * DPR); c.height = Math.round(h * DPR); }
      var k = w + "," + h + "," + img.offsetLeft + "," + img.offsetTop; // restyle the canvas only when the photo box moved
      if (k !== lastBox) { lastBox = k; c.style.width = w + "px"; c.style.height = h + "px"; c.style.left = img.offsetLeft + "px"; c.style.top = img.offsetTop + "px"; }
      var s = w / 790; g.setTransform(DPR * s, 0, 0, DPR * s, 0, 0); g.clearRect(0, 0, 790, 610);
      scene(reduce ? 6000 : now - t0);
    }
    if (!reduce) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
})();
