// Homepage hero: story animations drawn on top of the hero photos (laptop + phone). Final style "D" = build + light.
// Slide 1: a light runs round the ring and lights up each service card the girl is dreaming about.
// Slide 2: code really types on the developer's screen, and each service label lights up as it is built.
// Slide 3: a comet of light runs up the growth arrow, social icons get likes, the target ripples, SEO glints, the bars glow up.
(function () {
  var slider = document.querySelector(".hero-slider");
  if (!slider) return;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var DPR = Math.min(devicePixelRatio || 1, 1.6);

  // scenes in image pixels (d = laptop photo, p = phone photo)
  var R = function (x1, y1, x2, y2) { return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 }; };
  var S = {
    1: {
      d: { u: 1, rad: 40, ring: { x: 1308, y: 497, rx: 360, ry: 226 }, head: { x: 1955, y: 330 },
        cards: [R(1044, 162, 1284, 400), R(1368, 162, 1608, 389), R(1524, 389, 1776, 626), R(1272, 616, 1524, 842), R(960, 594, 1200, 821), R(792, 346, 1080, 605)] },
      p: { u: .95, rad: 24, ring: { x: 765, y: 686, rx: 192, ry: 136 }, head: { x: 870, y: 940 },
        cards: [R(625, 487, 757, 618), R(792, 487, 920, 614), R(885, 622, 1025, 752), R(752, 755, 890, 885), R(585, 755, 715, 882), R(497, 607, 655, 748)] }
    },
    2: {
      d: { u: .8, rad: 16, pane: R(1213, 376, 1338, 624), tag: R(1364, 589, 1476, 664),
        labels: [R(1215, 160, 1495, 286), R(1476, 193, 1738, 311), R(1663, 303, 1850, 420), R(1607, 513, 1757, 622)] },
      p: { u: .9, rad: 14, pane: R(698, 1148, 802, 1342), tag: R(843, 1340, 953, 1393),
        labels: [R(693, 818, 930, 897), R(812, 897, 1028, 973), R(697, 985, 860, 1068), R(857, 1007, 1062, 1087)] }
    },
    3: {
      d: { u: 1, arrow: [[1480, 880], [1340, 860], [1225, 800], [1200, 735], [1250, 655], [1360, 600], [1500, 575], [1650, 555], [1800, 520], [1930, 470], [2040, 400], [2130, 320], [2200, 240], [2250, 170]],
        icons: [[1505, 146, 62], [1284, 270, 58], [1176, 427, 58], [1224, 578, 56], [1944, 167, 50]], mag: [1920, 637, 100], target: [1536, 788, 78], bars: R(1530, 340, 1900, 585) },
      p: { u: .95, arrow: [[650, 1110], [597, 1104], [536, 1050], [579, 995], [688, 948], [796, 905], [887, 851], [948, 796], [985, 749]],
        icons: [[702, 724, 36], [594, 781, 36], [531, 865, 36], [533, 955, 34], [872, 738, 32]], mag: [862, 992, 54], target: [690, 1075, 46], bars: R(686, 845, 846, 948) }
    }
  };

  var slides = [].slice.call(slider.querySelectorAll(".hero-slide"));
  var items = slides.map(function (sl, i) {
    var media = sl.querySelector(".hero-media"), img = media.querySelector("img"), c = document.createElement("canvas");
    c.className = "hm-canvas"; media.appendChild(c);
    return { n: i + 1, sl: sl, img: img, c: c, g: c.getContext("2d"), t0: 0 };
  });

  // map image pixels onto the photo box exactly like object-fit: cover + object-position does
  var fit = function (it) {
    var cs = getComputedStyle(it.img);
    var bw = it.img.offsetWidth, bh = it.img.offsetHeight, nw = it.img.naturalWidth, nh = it.img.naturalHeight;
    if (!nw || !bw) return null;
    if (it.c.width !== Math.round(bw * DPR) || it.c.height !== Math.round(bh * DPR)) { it.c.width = Math.round(bw * DPR); it.c.height = Math.round(bh * DPR); }
    var s = Math.max(bw / nw, bh / nh), pos = cs.objectPosition.split(" ").map(parseFloat);
    var ox = (bw - nw * s) * (pos[0] / 100), oy = (bh - nh * s) * ((isNaN(pos[1]) ? 50 : pos[1]) / 100);
    // follow the photo's own zoom / drift so the effects stay glued to the picture
    // write the canvas style only when it changed (each write makes the browser redo styles)
    var st = [cs.transform === "none" ? "" : cs.transform, cs.transformOrigin, cs.translate, cs.scale], k = st.join("|");
    if (it.k !== k) { it.k = k; it.c.style.transform = st[0]; it.c.style.transformOrigin = st[1]; it.c.style.translate = st[2]; it.c.style.scale = st[3]; }
    return { s: s, ox: ox, oy: oy, phone: /-phone\./.test(it.img.currentSrc || it.img.src) };
  };

  var glow = function (g, x, y, r, col, a) {
    var gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, "rgba(255,255,255," + a + ")"); gr.addColorStop(.25, "rgba(" + col + "," + a * .9 + ")"); gr.addColorStop(1, "rgba(" + col + ",0)");
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill();
  };
  var rr = function (g, b, r) { g.beginPath(); g.roundRect(b.x, b.y, b.w, b.h, r); };
  var star = function (g, x, y, r, a) {
    g.save(); g.translate(x, y); g.fillStyle = "rgba(255,236,190," + a + ")"; g.shadowColor = "rgba(255,170,70," + a + ")"; g.shadowBlur = r * 3;
    g.beginPath(); for (var i = 0; i < 8; i++) { var ang = i * Math.PI / 4, rad = i % 2 ? r * .28 : r; g.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad); } g.closePath(); g.fill(); g.restore();
  };
  var heart = function (g, x, y, s, a) { // small orange "+1" notification badge
    g.save(); g.globalAlpha = a; g.translate(x, y); g.scale(s, s); g.fillStyle = "#f47721"; g.shadowColor = "rgba(244,119,33,.8)"; g.shadowBlur = 6;
    g.beginPath(); g.roundRect(-11, -8, 22, 16, 8); g.fill(); g.shadowBlur = 0; g.fillStyle = "#fff"; g.font = "800 11px Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("+1", 0, .5); g.restore();
  };

  /* ---------- Slide 1: ring light + cards lighting up ---------- */
  var scene1 = function (g, sc, t) {
    var u = sc.u, ring = sc.ring, a = t / 900; // one lap in about 5.6 s
    var cardA = sc.cards.map(function (b) { return Math.atan2((b.y + b.h / 2 - ring.y) / ring.ry, (b.x + b.w / 2 - ring.x) / ring.rx); });
    sc.cards.forEach(function (b, i) {
      var d = Math.abs(Math.atan2(Math.sin(a - cardA[i]), Math.cos(a - cardA[i]))), k = Math.max(0, 1 - d / .7);
      if (k <= 0) return;
      g.save(); rr(g, b, sc.rad);
      g.fillStyle = "rgba(255,240,220," + .28 * k + ")"; g.fill();
      g.shadowColor = "rgba(255,140,40," + k + ")"; g.shadowBlur = 40 * u; g.lineWidth = 5 * u; g.strokeStyle = "rgba(255,150,50," + .95 * k + ")"; g.stroke();
      g.restore();
      // a little burst of sparkles when the light arrives
      if (k > .75) for (var j = 0; j < 4; j++) { var sa = j * 1.57 + t / 300; star(g, b.x + b.w / 2 + Math.cos(sa) * b.w * .62, b.y + b.h / 2 + Math.sin(sa) * b.h * .62, 13 * u * k, k); }
    });
    for (var i = 14; i >= 0; i--) { // the light with a fading tail
      var aa = a - i * .045, x = ring.x + ring.rx * Math.cos(aa), y = ring.y + ring.ry * Math.sin(aa);
      glow(g, x, y, (i ? 16 : 34) * u * (1 - i / 18), "255,170,60", i ? .55 * (1 - i / 15) : 1);
    }
    for (var s = 0; s < 5; s++) { // idea sparkles above her head
      var ph = (t / 1400 + s / 5) % 1, sx = sc.head.x + Math.sin(s * 2.1 + t / 900) * 70 * u, sy = sc.head.y - ph * 160 * u;
      star(g, sx, sy, (8 + s % 3 * 4) * u, Math.sin(ph * Math.PI) * .9);
    }
  };

  /* ---------- Slide 2: code types on the screen, services light up ---------- */
  var CODE = [[["build", "f"], ["({", "p"]], [["  ui:", "v"], ["'clean'", "s"], [",", "p"]], [["  fast:", "v"], ["true", "k"], [",", "p"]], [["  app:", "v"], ["true", "k"], [",", "p"]],
    [["  seo:", "v"], ["true", "k"], [",", "p"]], [["  ads:", "v"], ["true", "k"]], [["})", "p"]], [["test", "f"], ["(site)", "p"]], [["fix", "f"], ["(bugs)", "p"]],
    [["deploy", "f"], ["()", "p"]], [["launch", "f"], ["()", "p"]], [["// live ✓", "c"]]];
  var COL = { f: "#ffd27a", p: "#e9e3f2", v: "#9cdcfe", s: "#b8e986", n: "#ff9d5c", k: "#ff8a3d", c: "#7fe0a6" };
  var CHARS = CODE.map(function (l) { return l.reduce(function (n, p) { return n + p[0].length; }, 0); });
  var TOTAL = CHARS.reduce(function (a, b) { return a + b; }, 0);
  var MAXC = Math.max.apply(null, CHARS);
  // types the code so it fills the whole screen: the last line "// live" sits at the very bottom
  var drawCode = function (g, sc, t, speed) {
    var T = sc.codeT, p = T ? { x: 0, y: 0, w: T.w, h: T.h } : sc.pane, typed = Math.min(TOTAL, Math.floor(t / (speed || 34)));
    var pad = p.h * .035, lh = (p.h - pad * 2) / CODE.length, fs = Math.min(lh / 1.2, (p.w - pad * 2) / (MAXC * .6));
    g.save();
    if (T) { g.translate(T.x, T.y); g.transform(1, T.b, T.c, 1, 0, 0); g.beginPath(); g.rect(0, 0, T.w, T.h); g.clip(); }
    else { rr(g, p, 6); g.fillStyle = "rgba(16,12,26,.94)"; g.fill(); g.clip(); }
    g.font = "800 " + fs + "px Consolas, 'Courier New', monospace"; g.textBaseline = "middle"; g.lineWidth = fs * .06; g.lineJoin = "round";
    var left = typed, cx = p.x + pad, cy = p.y + pad + lh / 2;
    for (var li = 0; li < CODE.length && left > 0; li++) {
      var x = p.x + pad, y = p.y + pad + lh * (li + .5);
      for (var pi = 0; pi < CODE[li].length && left > 0; pi++) {
        var txt = CODE[li][pi][0].slice(0, left); left -= txt.length;
        g.fillStyle = g.strokeStyle = COL[CODE[li][pi][1]]; g.shadowColor = "rgba(10,6,18,.9)"; g.shadowBlur = 4; g.strokeText(txt, x, y); g.fillText(txt, x, y); x += g.measureText(txt).width;
      }
      cx = x; cy = y;
    }
    if (Math.floor(t / 400) % 2) { g.fillStyle = "#ffb070"; g.shadowBlur = 8; g.fillRect(cx + 1, cy - fs * .5, fs * .5, fs); }
    g.restore();
    var done = 0, acc = 0; for (var i = 0; i < CODE.length; i++) { acc += CHARS[i]; if (typed >= acc) done = i + 1; }
    return { typed: typed, done: done, all: typed >= TOTAL };
  };
  var scene2 = function (g, sc, t) {
    var u = sc.u, r = drawCode(g, sc, t), typed = r.typed, done = r.done;
    // each finished line lights the next service label (website, app, design, growth)
    var done = 0, acc = 0; for (var i = 0; i < CODE.length; i++) { acc += CHARS[i]; if (typed >= acc) done = i + 1; }
    sc.labels.forEach(function (b, i) {
      var on = done >= 3 + i * 2, k = on ? .75 + .25 * Math.sin(t / 260 + i) : 0;
      if (!on) return;
      g.save(); rr(g, b, sc.rad); g.fillStyle = "rgba(255,190,110," + .16 * k + ")"; g.fill();
      g.shadowColor = "rgba(255,130,30,1)"; g.shadowBlur = 34 * u; g.lineWidth = 4 * u; g.strokeStyle = "rgba(255,160,70," + k + ")"; g.stroke(); g.restore();
    });
    if (typed >= TOTAL) { // launched: the </> tag pulses
      var k2 = .6 + .4 * Math.sin(t / 180);
      g.save(); rr(g, sc.tag, 12); g.shadowColor = "rgba(255,140,40,1)"; g.shadowBlur = 40 * u; g.lineWidth = 5 * u; g.strokeStyle = "rgba(255,170,80," + k2 + ")"; g.stroke(); g.restore();
    }
  };

  /* ---------- Slide 3: comet up the arrow, likes, ripples, glint, rising glow ---------- */
  var pathAt = function (pts, q) {
    var L = [], tot = 0; for (var i = 1; i < pts.length; i++) { var l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); L.push(l); tot += l; }
    var d = q * tot; for (var j = 0; j < L.length; j++) { if (d <= L[j]) { var f = d / L[j]; return [pts[j][0] + (pts[j + 1][0] - pts[j][0]) * f, pts[j][1] + (pts[j + 1][1] - pts[j][1]) * f]; } d -= L[j]; }
    return pts[pts.length - 1];
  };
  var scene3 = function (g, sc, t) {
    var u = sc.u, b = sc.bars;
    // rising glow through the bar chart
    var ph = (t / 1600) % 1, by = b.y + b.h * (1 - ph);
    g.save(); g.beginPath(); g.rect(b.x, b.y, b.w, b.h); g.clip();
    var lg = g.createLinearGradient(0, by - 60 * u, 0, by + 60 * u); lg.addColorStop(0, "rgba(255,200,120,0)"); lg.addColorStop(.5, "rgba(255,230,170,.55)"); lg.addColorStop(1, "rgba(255,200,120,0)");
    g.globalCompositeOperation = "lighter"; g.fillStyle = lg; g.fillRect(b.x, by - 60 * u, b.w, 120 * u); g.restore();
    // target ripples
    var tg = sc.target; for (var r = 0; r < 2; r++) { var q = ((t / 1300) + r / 2) % 1; g.beginPath(); g.arc(tg[0], tg[1], tg[2] * (1 + q * 1.1), 0, 6.283); g.lineWidth = 4 * u; g.strokeStyle = "rgba(255,150,60," + (1 - q) * .8 + ")"; g.stroke(); }
    // SEO magnifier glint going round the glass
    var m = sc.mag, ga = t / 500; g.save(); g.beginPath(); g.arc(m[0], m[1], m[2] * .86, ga, ga + 1.1); g.lineWidth = 7 * u; g.lineCap = "round";
    g.shadowColor = "#fff"; g.shadowBlur = 18 * u; g.strokeStyle = "rgba(255,255,255,.9)"; g.stroke(); g.restore();
    // social icons get likes one after another
    sc.icons.forEach(function (ic, i) {
      var q = ((t / 1000) - i * .35) % 1.75; if (q < 0 || q > 1) return;
      g.beginPath(); g.arc(ic[0], ic[1], ic[2] * (1 + q * .7), 0, 6.283); g.lineWidth = 4 * u; g.strokeStyle = "rgba(255,170,80," + (1 - q) * .9 + ")"; g.stroke();
      heart(g, ic[0] + ic[2] * .6 + q * 18 * u, ic[1] - ic[2] * .5 - q * 90 * u, 2.4 * u, 1 - q * q);
    });
    // comet of light running up the arrow, then a burst at the tip
    var c = (t / 2300) % 1, run = Math.min(1, c / .8);
    for (var k = 18; k >= 0; k--) { var p = pathAt(sc.arrow, Math.max(0, run - k * .018)); glow(g, p[0], p[1], (k ? 22 : 44) * u * (1 - k / 22), "255,196,70", k ? .6 * (1 - k / 19) : 1); }
    if (c > .8) { var tip = sc.arrow[sc.arrow.length - 1], bq = (c - .8) / .2; for (var s = 0; s < 8; s++) { var sa = s * .785; star(g, tip[0] + Math.cos(sa) * bq * 90 * u, tip[1] + Math.sin(sa) * bq * 90 * u, 14 * u * (1 - bq), 1 - bq); } }
  };


  /* ================= extra positions for styles B and C ================= */
  S[2].d.codeT = { x: 1258, y: 398, w: 114, h: 226, b: -.02, c: -.2 }; S[2].p.codeT = { x: 737, y: 1172, w: 94, h: 168, b: -.06, c: -.27 };
  S[2].d.preview = R(1300, 383, 1493, 528); S[2].d.keys = R(1121, 646, 1402, 676);
  S[2].p.preview = R(803, 1172, 948, 1310); S[2].p.keys = R(580, 1390, 850, 1425);
  S[3].d.globe = [1680, 440]; S[3].p.globe = [770, 880];
  S[3].d.notes = [[2040, 470], [2040, 548], [2040, 626]]; S[3].p.notes = [[640, 520], [690, 584], [640, 648]];
  S[3].d.ns = .95; S[3].p.ns = .78;
  var V = "D";
  var ease = function (x) { x = Math.max(0, Math.min(1, x)); return 1 - Math.pow(1 - x, 3); };
  var tick = function (g, x, y, r, a) { // round orange badge with a white tick
    if (r <= 0) return;
    g.save(); g.globalAlpha = a; g.fillStyle = "#f47721"; g.shadowColor = "rgba(244,119,33,.8)"; g.shadowBlur = r; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill();
    g.shadowBlur = 0; g.strokeStyle = "#fff"; g.lineWidth = r * .28; g.lineCap = "round"; g.lineJoin = "round";
    g.beginPath(); g.moveTo(x - r * .42, y + r * .02); g.lineTo(x - r * .1, y + r * .34); g.lineTo(x + r * .45, y - r * .3); g.stroke(); g.restore();
  };
  var traceRect = function (g, b, r, q, u) { // draws a box border as a growing line
    g.save(); rr(g, b, r); g.setLineDash([2 * (b.w + b.h) * q, 99999]); g.lineWidth = 5 * u; g.strokeStyle = "rgba(255,150,50,.95)";
    g.shadowColor = "rgba(255,130,30,1)"; g.shadowBlur = 26 * u; g.stroke(); g.restore();
  };
  var flow = function (g, from, to, bend, t, n, u, col) { // a stream of light particles on a curve
    for (var i = 0; i < n; i++) {
      var q = ((t / 900) + i / n) % 1, mx = (from[0] + to[0]) / 2 + bend[0], my = (from[1] + to[1]) / 2 + bend[1];
      var x = (1 - q) * (1 - q) * from[0] + 2 * (1 - q) * q * mx + q * q * to[0], y = (1 - q) * (1 - q) * from[1] + 2 * (1 - q) * q * my + q * q * to[1];
      glow(g, x, y, (7 + 6 * Math.sin(q * Math.PI)) * u, col || "255,170,70", .9 * Math.sin(q * Math.PI));
    }
  };
  var centre = function (b) { return [b.x + b.w / 2, b.y + b.h / 2]; };

  /* ---------- B: BLUEPRINT BUILD - everything gets drawn, built and ticked off ---------- */
  var b1 = function (g, sc, t) {
    var u = sc.u, ring = sc.ring, rq = V === "D" ? 0 : ease(t / 1400);
    g.save(); g.beginPath(); g.ellipse(ring.x, ring.y, ring.rx, ring.ry, 0, -Math.PI / 2, -Math.PI / 2 + 6.283 * rq); g.lineWidth = 5 * u; g.strokeStyle = "rgba(255,160,60,.95)";
    g.shadowColor = "rgba(255,140,30,1)"; g.shadowBlur = 22 * u; g.stroke(); g.restore();
    sc.cards.forEach(function (b, k) {
      var q = (t - 900 - k * 520) / 450;
      if (q <= 0) return;
      if (q < 1) { traceRect(g, b, sc.rad, ease(q), u); return; }
      var f = Math.max(0, 1 - (q - 1) * 1.6);
      g.save(); rr(g, b, sc.rad); g.fillStyle = "rgba(255,245,230," + .45 * f + ")"; g.fill(); g.lineWidth = 3 * u; g.strokeStyle = "rgba(255,160,70,.55)"; g.stroke(); g.restore();
      tick(g, b.x + b.w - 6 * u, b.y + 6 * u, 20 * u * ease((q - 1) * 3), 1);
    });
  };
  var b2 = function (g, sc, t) {
    var u = sc.u, r = drawCode(g, sc, t, 30), pv = sc.preview, bq = t / 4200;
    // the website preview builds itself block by block
    if (V !== "D") {
    g.save(); rr(g, pv, 10); g.fillStyle = "rgba(252,247,242,.97)"; g.fill(); g.clip();
    var pad = pv.w * .06, ww = pv.w - pad * 2, y = pv.y + pad;
    var blk = function (i, x, yy, w, h, col) { var k = ease(bq * 9 - i); if (k <= 0) return; g.globalAlpha = k; g.fillStyle = col; g.beginPath(); g.roundRect(x, yy + (1 - k) * 8 * u, w, h, 3 * u); g.fill(); g.globalAlpha = 1; };
    blk(0, pv.x + pad, y, ww * .35, pv.h * .06, "#f47721"); blk(1, pv.x + pad + ww * .55, y, ww * .45, pv.h * .06, "#d9cfc6");
    var hg = g.createLinearGradient(0, y + pv.h * .12, 0, y + pv.h * .5); hg.addColorStop(0, "#ffb37a"); hg.addColorStop(1, "#f47721");
    blk(2, pv.x + pad, y + pv.h * .12, ww, pv.h * .36, hg);
    blk(3, pv.x + pad, y + pv.h * .53, ww * .7, pv.h * .05, "#3a3036"); blk(4, pv.x + pad, y + pv.h * .61, ww * .5, pv.h * .04, "#b8ada5");
    for (var c = 0; c < 3; c++) blk(5 + c * .5, pv.x + pad + c * (ww / 3), y + pv.h * .7, ww / 3 - pad * .5, pv.h * .18, "#f3e6db");
    g.restore();
    }
    sc.labels.forEach(function (b, i) { if (r.done >= 3 + i * 2) { traceRect(g, b, sc.rad, 1, u * .7); tick(g, b.x + b.w - 4 * u, b.y + 4 * u, 17 * u, 1); } });
    if (r.all) tick(g, sc.tag.x + sc.tag.w / 2, sc.tag.y - 22 * u, 24 * u, .6 + .4 * Math.sin(t / 200));
  };
  var b3 = function (g, sc, t) {
    var u = sc.u, q = ease(t / 1800), pts = sc.arrow, n = 60;
    g.save(); g.lineWidth = 7 * u; g.lineCap = "round"; g.lineJoin = "round"; var gg = g.createLinearGradient(sc.arrow[0][0], 0, sc.arrow[sc.arrow.length - 1][0], 0); gg.addColorStop(0, "rgba(255,196,80,.55)"); gg.addColorStop(1, "rgba(255,214,120,.95)"); g.strokeStyle = gg; g.shadowColor = "rgba(255,170,40,1)"; g.shadowBlur = 20 * u;
    g.beginPath(); for (var i = 0; i <= n * q; i++) { var p = pathAt(pts, i / n); if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); } g.stroke(); g.restore();
    var hp = pathAt(pts, q); glow(g, hp[0], hp[1], 40 * u, "255,180,70", q < 1 ? 1 : .6 + .4 * Math.sin(t / 200));
    // result notifications pop in one after another
    var notes = ["✉  New enquiry", "↑  +1 new follower", "★  Found on Google"];
    sc.notes.forEach(function (p, i) {
      var k = ease((t - 1400 - i * 650) / 450); if (k <= 0) return;
      var s = sc.ns * u, w = 250 * s, h = 60 * s, x = p[0], y = p[1] + (1 - k) * 30 * s;
      g.save(); g.globalAlpha = k; g.shadowColor = "rgba(120,60,20,.35)"; g.shadowBlur = 24 * s; g.fillStyle = "rgba(255,255,255,.96)";
      g.beginPath(); g.roundRect(x, y, w, h, 16 * s); g.fill(); g.shadowBlur = 0; g.fillStyle = "#f47721"; g.beginPath(); g.roundRect(x, y, 8 * s, h, [16 * s, 0, 0, 16 * s]); g.fill();
      g.fillStyle = "#2a2226"; g.font = "700 " + 21 * s + "px 'DM Sans', Arial, sans-serif"; g.textBaseline = "middle"; g.fillText(notes[i], x + 26 * s, y + h / 2); g.restore();
    });
  };

  /* ---------- C: IDEA FLOW - light flows from the person into the work ---------- */
  var c1 = function (g, sc, t) {
    var u = sc.u, k = Math.floor(t / 900) % 6, local = (t % 900) / 900, b = sc.cards[k], to = centre(b), from = [sc.head.x - 30 * u, sc.head.y - 40 * u];
    flow(g, from, to, [0, -160 * u], t, 9, u);
    var lit = ease(local * 2.2);
    g.save(); rr(g, b, sc.rad); g.fillStyle = "rgba(255,240,220," + .3 * lit + ")"; g.fill(); g.shadowColor = "rgba(255,140,40,1)"; g.shadowBlur = 40 * u; g.lineWidth = 5 * u;
    g.strokeStyle = "rgba(255,150,50," + lit + ")"; g.stroke(); g.restore();
    for (var j = 0; j < 6; j++) { var a = j * 1.047 + local * 2, d = (40 + local * 70) * u; star(g, to[0] + Math.cos(a) * (b.w / 2 + d * .4), to[1] + Math.sin(a) * (b.h / 2 + d * .4), 11 * u * (1 - local), 1 - local); }
    glow(g, from[0], from[1], 46 * u, "255,190,90", .55 + .25 * Math.sin(t / 250));
  };
  var c2 = function (g, sc, t) {
    var u = sc.u, r = drawCode(g, sc, t, 34), kc = centre(sc.keys), pc = [sc.pane.x + sc.pane.w / 2, sc.pane.y + sc.pane.h];
    flow(g, kc, pc, [-40 * u, -10 * u], t, 7, u, "255,190,110");
    var k = Math.min(3, Math.floor(r.done / 3)), lb = sc.labels[k];
    flow(g, [sc.pane.x + sc.pane.w, sc.pane.y + sc.pane.h * .3], centre(lb), [0, -60 * u], t * 1.2, 8, u);
    sc.labels.forEach(function (b, i) {
      if (i > k) return; var on = i === k ? .7 + .3 * Math.sin(t / 160) : .55;
      g.save(); rr(g, b, sc.rad); g.shadowColor = "rgba(255,130,30,1)"; g.shadowBlur = 30 * u; g.lineWidth = 4 * u; g.strokeStyle = "rgba(255,160,70," + on + ")"; g.stroke(); g.restore();
    });
  };
  var c3 = function (g, sc, t) {
    var u = sc.u, gc = sc.globe, fill = Math.min(1, t / 3000);
    sc.icons.forEach(function (ic, i) { flow(g, [ic[0], ic[1]], gc, [(gc[0] - ic[0]) * .1, -60 * u], t + i * 300, 5, u); });
    glow(g, gc[0], gc[1], (120 + 120 * fill) * u, "255,170,70", .35 + .35 * fill + .1 * Math.sin(t / 200));
    if (fill >= 1) { var c = ((t - 3000) / 1400) % 1, run = ease(c / .85); for (var k = 14; k >= 0; k--) { var p = pathAt(sc.arrow, Math.max(0, run - k * .02)); glow(g, p[0], p[1], (k ? 20 : 44) * u * (1 - k / 18), "255,190,80", k ? .55 * (1 - k / 15) : 1); } }
  };
  /* ---------- D: FINAL - Blueprint Build first, then the Light Story keeps it alive ---------- */
  var A1 = scene1, A2 = scene2, A3 = scene3;
  var d1 = function (g, sc, t) { b1(g, sc, t * 1.25); if (t > 1100) A1(g, sc, t - 1100); };
  var d2 = function (g, sc, t) { A2(g, sc, t); b2(g, sc, t); };
  var d3 = function (g, sc, t) { if (t > 1700) A3(g, sc, t - 1700); b3(g, sc, t); };
  if (V === "D") { scene1 = d1; scene2 = d2; scene3 = d3; }
  if (V === "B") { scene1 = b1; scene2 = b2; scene3 = b3; }
  if (V === "C") { scene1 = c1; scene2 = c2; scene3 = c3; }
  var smooth = function (p) { for (var k = 0; k < 3; k++) { var o = [p[0]]; for (var i = 0; i < p.length - 1; i++) { var a = p[i], b = p[i + 1]; o.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } o.push(p[p.length - 1]); p = o; } return p; };
  S[3].d.arrow = smooth(S[3].d.arrow); S[3].p.arrow = smooth(S[3].p.arrow);
  var SCENES = { 1: scene1, 2: scene2, 3: scene3 };
  var visible = true;
  new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(slider);
  // restart each slide's story when it becomes active
  new MutationObserver(function () { items.forEach(function (it) { var on = it.sl.classList.contains("is-active"); if (on && !it.on) it.t0 = performance.now(); it.on = on; }); })
    .observe(slider, { subtree: true, attributes: true, attributeFilter: ["class"] });
  items.forEach(function (it) { it.on = it.sl.classList.contains("is-active"); it.t0 = performance.now(); });

  // laptops / tablets show the hero videos and hide these canvases (css/cms.css, min-width: 601px): no drawing there
  var hidden = matchMedia("(min-width: 601px)");
  var frame = function (now) {
    if (visible && !document.hidden && !hidden.matches) items.forEach(function (it) {
      var show = it.sl.classList.contains("is-active") || it.sl.classList.contains("is-leaving");
      if (!show) return;
      var f = fit(it); if (!f) return;
      var g = it.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, it.c.width, it.c.height);
      var sc = S[it.n] && S[it.n][f.phone ? "p" : "d"]; if (!sc) return;
      g.setTransform(DPR * f.s, 0, 0, DPR * f.s, DPR * f.ox, DPR * f.oy);
      SCENES[it.n](g, sc, reduce ? 4000 : now - it.t0);
    });
    if (!reduce) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
})();
