/* ==========================================================================
   Blog pages: the light/dark switch, the article lists drawn from posts.js,
   and, on an article page, its views, like button, share buttons and the
   "How to cite this article" box.

   An article page needs only two empty elements for those:
     <div data-post-bar></div>   under the byline (views, like, share)
     <div data-post-end></div>   after the text (like, share, how to cite)
   ========================================================================== */
(function () {
  "use strict";
  var doc = document, root = doc.documentElement;
  var posts = (window.POSTS || []).slice().sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });

  var esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  var ARROW = '<svg class="ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 12 12 4M5.5 4H12v6.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var HEART = '<svg class="ico ico--heart" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 13.6S2.4 10.3 2.4 6.3A3 3 0 0 1 8 4.8a3 3 0 0 1 5.6 1.5c0 4-5.6 7.3-5.6 7.3Z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>';
  var EYE = '<svg class="ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8Z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/><circle cx="8" cy="8" r="2" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>';

  var BLOG = "Ledger Lines";      // the blog's name: the source named in every article's citation
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  function parts(iso) { var m = /^(\d{4})-(\d\d)-(\d\d)/.exec(iso || ""); return m ? { y: +m[1], m: +m[2], d: +m[3] } : null; }
  function day(iso) { var p = parts(iso); return p ? p.d + " " + MONTHS[p.m - 1] + " " + p.y : iso; }
  var outside = function (p) { return /^https?:\/\//i.test(p.url); };
  var target = function (p) { return outside(p) ? ' target="_blank" rel="noopener"' : ""; };
  var here = decodeURIComponent(location.pathname.split("/").pop() || "index.html");

  // the newest article, shown large on the blog page
  var lead = doc.getElementById("latest");
  if (lead && posts.length) {
    var p = posts[0];
    lead.innerHTML = '<a class="lead-post" href="' + esc(p.url) + '"' + target(p) + ">" +
      '<span class="lead-post__meta">Latest <i>/</i> <time datetime="' + esc(p.date) + '">' + esc(day(p.date)) + "</time></span>" +
      '<span class="lead-post__title">' + esc(p.title) + "</span>" +
      (p.summary ? '<span class="lead-post__sum">' + esc(p.summary) + "</span>" : "") +
      (p.keywords && p.keywords.length ? '<span class="keys">' + p.keywords.map(function (k) { return "<span>" + esc(k) + "</span>"; }).join("") + "</span>" : "") +
      '<span class="lead-post__go">Read the article' + ARROW + "</span></a>";
  }

  // every article: date, name, link
  var list = doc.getElementById("posts");
  if (list) {
    list.innerHTML = posts.map(function (p) {
      var current = !outside(p) && p.url === here;
      var inner = '<time datetime="' + esc(p.date) + '">' + esc(day(p.date)) + "</time>" +
        '<span class="posts__title">' + esc(p.title) + "</span>" +
        (current ? '<span class="posts__here">This article</span>' : '<span class="posts__go">' + (outside(p) ? "Open" : "Read") + ARROW + "</span>");
      return "<li>" + (current ? '<span class="posts__row is-current">' + inner + "</span>"
        : '<a class="posts__row" href="' + esc(p.url) + '"' + target(p) + ">" + inner + "</a>") + "</li>";
    }).join("");
    var count = doc.getElementById("postCount");
    if (count) count.textContent = posts.length === 1 ? "1 article" : posts.length + " articles";
  }

  // theme (shared with the main site)
  var btn = doc.getElementById("themeBtn"), meta = doc.querySelector('meta[name="theme-color"]');
  var paint = function () { if (meta) meta.content = root.dataset.theme === "light" ? "#f3eee4" : "#0a0c10"; };
  paint();
  if (btn) btn.addEventListener("click", function () {
    var t = root.dataset.theme === "light" ? "dark" : "light";
    root.dataset.theme = t; paint();
    try { localStorage.setItem("theme", t); } catch (e) { /* not saved */ }
  });

  /* ======================================================================
     Article page: views, like, share, how to cite
     ====================================================================== */
  var bar = doc.querySelector("[data-post-bar]"), end = doc.querySelector("[data-post-end]");
  if (!bar && !end) return;

  // the article's keywords, from posts.js, under its opening paragraph
  (function () {
    var post = posts.filter(function (p) { return !outside(p) && p.url === here; })[0], leadEl = doc.querySelector(".post__lead");
    if (!post || !post.keywords || !post.keywords.length || !leadEl) return;
    var box = doc.createElement("p");
    box.className = "keys keys--post";
    box.innerHTML = '<b>Keywords</b>' + post.keywords.map(function (k) { return "<span>" + esc(k) + "</span>"; }).join("");
    leadEl.parentNode.insertBefore(box, leadEl.nextSibling);
  })();

  var slug = here.replace(/\.html?$/i, "");
  var titleEl = doc.querySelector(".post__title"), timeEl = doc.querySelector(".post__by time");
  var title = titleEl ? titleEl.textContent.trim() : doc.title;
  var date = timeEl ? timeEl.getAttribute("datetime") : "";
  var url = location.origin + location.pathname;

  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } },
  };

  /* ---- counters ---------------------------------------------------------
     Views and likes are kept by a free public counter (abacus.jasoncameron.dev),
     because this site has no server of its own. The counter knows only a code
     for the blog and the article's file name. If it cannot be reached, the
     numbers are simply not shown. */
  var COUNTER = "https://abacus.jasoncameron.dev/";
  var local = /^(localhost|127\.|\[::1\])/.test(location.hostname) || location.protocol === "file:";
  var SPACE = "k7m3x9q2-blog" + (local ? "-test" : "");
  var keyOf = function (kind) { return slug.slice(0, 56) + "-" + kind; };
  function counter(action, kind) {
    return fetch(COUNTER + action + "/" + SPACE + "/" + encodeURIComponent(keyOf(kind)))
      .then(function (r) {
        if (r.status === 404) return { value: 0 };
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      })
      .then(function (j) { return Number(j.value) || 0; });
  }
  var nice = function (n) { return n.toLocaleString("en-GB"); };

  var liked = store.get("liked:" + slug) === "1", likes = null;

  function likeButton() {
    return '<button class="pill like" type="button" data-like aria-pressed="' + liked + '">' + HEART +
      '<span data-like-label>' + (liked ? "Liked" : "Like") + '</span><b data-like-count hidden></b></button>';
  }
  function shareButtons() {
    var u = encodeURIComponent(url), t = encodeURIComponent(title);
    return '<span class="share__label">Share</span>' +
      '<a class="pill" href="https://www.linkedin.com/sharing/share-offsite/?url=' + u + '" target="_blank" rel="noopener">LinkedIn</a>' +
      '<a class="pill" href="https://x.com/intent/post?text=' + t + "&url=" + u + '" target="_blank" rel="noopener">X</a>' +
      '<button class="pill" type="button" data-wechat>WeChat</button>' +
      '<a class="pill" href="https://www.facebook.com/sharer/sharer.php?u=' + u + '" target="_blank" rel="noopener">Facebook</a>' +
      '<button class="pill" type="button" data-copy-link>Copy link</button>';
  }

  if (bar) {
    bar.className = "post__bar";
    bar.innerHTML = '<div class="post__stats"><span class="views" data-views hidden>' + EYE + "<span></span></span>" + likeButton() + "</div>" +
      '<div class="share">' + shareButtons() + "</div>";
  }

  if (end) {
    var d = parts(date) || { y: new Date().getFullYear(), m: 1, d: 1 };
    var longest = title.replace(/[^A-Za-z0-9 ]/g, "").split(/\s+/).reduce(function (a, w) { return w.length > a.length ? w : a; }, "");
    var citeA = "Rabetti, D (" + d.y + "), “" + title + "”, ", citeB = ", " + d.d + " " + MONTHS[d.m - 1] + ", " + url + ".";
    var cite = citeA + BLOG + citeB;      // the text that "Copy citation" copies; on the page the blog's name is in italics
    var bib = "@misc{rabetti" + d.y + longest.toLowerCase() + ",\n" +
      "  author       = {Rabetti, Daniel},\n" +
      "  title        = {" + title + "},\n" +
      "  year         = {" + d.y + "},\n" +
      "  month        = " + MONTHS[d.m - 1].slice(0, 3).toLowerCase() + ",\n" +
      "  howpublished = {" + BLOG + " (blog), " + d.d + " " + MONTHS[d.m - 1] + " " + d.y + "},\n" +
      "  url          = {" + url + "}\n}";
    end.className = "post__end";
    end.innerHTML =
      '<div class="post__bar post__bar--end"><div class="post__stats"><span class="views" data-views hidden>' + EYE + "<span></span></span>" + likeButton() + "</div>" +
      '<div class="share">' + shareButtons() + "</div></div>" +
      '<section class="cite" aria-labelledby="citeTitle">' +
      '<h2 class="cite__title" id="citeTitle">How to cite this article</h2>' +
      '<p class="cite__text" data-cite-text>' + esc(citeA) + "<em>" + esc(BLOG) + "</em>" + esc(citeB) + "</p>" +
      '<div class="cite__tools"><button class="pill" type="button" data-copy="cite">Copy citation</button>' +
      '<button class="pill" type="button" data-bib-toggle aria-expanded="false">BibTeX</button></div>' +
      '<div class="cite__bib" data-bib hidden><pre>' + esc(bib) + '</pre><button class="pill" type="button" data-copy="bib">Copy BibTeX</button></div>' +
      "</section>" +
      // shown only while the email alerts are switched on (js/alerts.js)
      '<p class="alerts-line"><button type="button" class="btn btn--sm btn--line" data-alerts-open="ledger">Email me new articles</button></p>';
    end._cite = cite; end._bib = bib;
  }

  function each(sel, fn) { Array.prototype.forEach.call(doc.querySelectorAll(sel), fn); }

  function showViews(n) {
    each("[data-views]", function (el) { el.hidden = false; el.lastChild.textContent = nice(n) + (n === 1 ? " view" : " views"); });
  }
  function showLikes() {
    each("[data-like]", function (b) {
      b.setAttribute("aria-pressed", String(liked));
      b.querySelector("[data-like-label]").textContent = liked ? "Liked" : "Like";
      var c = b.querySelector("[data-like-count]");
      c.hidden = likes === null; if (likes !== null) c.textContent = nice(likes);
    });
  }

  // a visit is counted once per browser every 12 hours; otherwise the number is only read
  var seen = Number(store.get("viewed:" + slug)) || 0, fresh = Date.now() - seen < 12 * 3600 * 1000;
  counter(fresh ? "get" : "hit", "v").then(function (n) {
    if (!fresh) store.set("viewed:" + slug, String(Date.now()));
    showViews(n);
  }).catch(function () { /* no number shown */ });
  counter("get", "l").then(function (n) { likes = Math.max(n, liked ? 1 : 0); showLikes(); }).catch(function () { /* no number shown */ });

  each("[data-like]", function (b) {
    b.addEventListener("click", function () {
      if (liked) return;
      liked = true; store.set("liked:" + slug, "1");
      if (likes !== null) likes++;
      showLikes();
      each("[data-like]", function (x) { x.classList.add("is-pop"); });
      counter("hit", "l").then(function (n) { likes = n; showLikes(); }).catch(function () { /* kept locally */ });
    });
  });

  // copying
  function copy(text, button) {
    var done = function () {
      var old = button.textContent; button.textContent = "Copied";
      setTimeout(function () { button.textContent = old; }, 1600);
    };
    var fallback = function () {
      var ta = doc.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
      doc.body.appendChild(ta); ta.select();
      try { doc.execCommand("copy"); done(); } catch (e) { /* nothing copied */ }
      doc.body.removeChild(ta);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback);
    else fallback();
  }
  each("[data-copy-link]", function (b) { b.addEventListener("click", function () { copy(url, b); }); });
  each("[data-copy]", function (b) {
    b.addEventListener("click", function () { copy(b.getAttribute("data-copy") === "bib" ? end._bib : end._cite, b); });
  });
  each("[data-bib-toggle]", function (b) {
    b.addEventListener("click", function () {
      var box = doc.querySelector("[data-bib]"), open = box.hidden;
      box.hidden = !open; b.setAttribute("aria-expanded", String(open));
    });
  });

  // WeChat has no share link: it reads a QR code, so the button shows one for this page
  var dialog = null;
  each("[data-wechat]", function (b) {
    b.addEventListener("click", function () {
      if (!dialog) {
        dialog = doc.createElement("dialog");
        dialog.className = "qr";
        var m = qrMatrix(url);
        dialog.innerHTML = '<h2 class="qr__title">Share on WeChat</h2>' +
          (m ? '<div class="qr__code">' + qrSvg(m) + "</div><p>Open WeChat, tap “Scan”, and point the camera at this code. The article opens in WeChat, where it can be sent to a chat or posted to Moments.</p>"
            : "<p>Copy this address and paste it into WeChat:</p>") +
          '<p class="qr__url">' + esc(url) + '</p><button class="btn btn--sm btn--line" type="button" data-close>Close</button>';
        doc.body.appendChild(dialog);
        dialog.querySelector("[data-close]").addEventListener("click", function () { dialog.close(); });
        dialog.addEventListener("click", function (ev) { if (ev.target === dialog) dialog.close(); });
      }
      if (dialog.showModal) dialog.showModal(); else dialog.setAttribute("open", "");
    });
  });

  /* ---- a small QR code maker (byte mode, error correction M, versions 1-10) ---- */
  function qrMatrix(text) {
    // [data codewords per block ..., error-correction codewords per block] for versions 1-10 at level M
    var SPEC = [null, [[16], 10], [[28], 16], [[44], 26], [[32, 32], 18], [[43, 43], 24], [[27, 27, 27, 27], 16],
      [[31, 31, 31, 31], 18], [[38, 38, 39, 39], 22], [[36, 36, 36, 37, 37], 22], [[43, 43, 43, 43, 44], 26]];
    var ALIGN = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
    var bytes = [], i, j, s = unescape(encodeURIComponent(text));
    for (i = 0; i < s.length; i++) bytes.push(s.charCodeAt(i));

    var ver = 0, cap = 0;
    for (var v = 1; v <= 10; v++) {
      cap = SPEC[v][0].reduce(function (a, b) { return a + b; }, 0);
      if (bytes.length * 8 + 4 + (v < 10 ? 8 : 16) <= cap * 8) { ver = v; break; }
    }
    if (!ver) return null;

    // the bit stream: mode, length, data, terminator, padding
    var bits = [];
    var put = function (val, len) { for (var k = len - 1; k >= 0; k--) bits.push((val >>> k) & 1); };
    put(4, 4); put(bytes.length, ver < 10 ? 8 : 16);
    bytes.forEach(function (b) { put(b, 8); });
    put(0, Math.min(4, cap * 8 - bits.length));
    while (bits.length % 8) bits.push(0);
    for (var pad = 0xEC; bits.length < cap * 8; pad ^= 0xEC ^ 0x11) put(pad, 8);
    var data = [];
    for (i = 0; i < bits.length; i += 8) { var byte = 0; for (j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j]; data.push(byte); }

    // Reed-Solomon error correction over GF(256)
    var mul = function (x, y) { var z = 0; for (var k = 7; k >= 0; k--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> k) & 1) * x; } return z; };
    var ecLen = SPEC[ver][1], div = [], rootPow = 1;
    for (i = 0; i < ecLen - 1; i++) div.push(0);
    div.push(1);
    for (i = 0; i < ecLen; i++) {
      for (j = 0; j < div.length; j++) { div[j] = mul(div[j], rootPow); if (j + 1 < div.length) div[j] ^= div[j + 1]; }
      rootPow = mul(rootPow, 2);
    }
    var blocks = [], pos = 0;
    SPEC[ver][0].forEach(function (len) {
      var d = data.slice(pos, pos + len), rem = div.map(function () { return 0; });
      pos += len;
      d.forEach(function (b) {
        var f = b ^ rem.shift(); rem.push(0);
        div.forEach(function (c, k) { rem[k] ^= mul(c, f); });
      });
      blocks.push({ d: d, e: rem });
    });
    var all = [], longest = Math.max.apply(null, SPEC[ver][0]);
    for (i = 0; i < longest; i++) blocks.forEach(function (b) { if (i < b.d.length) all.push(b.d[i]); });
    for (i = 0; i < ecLen; i++) blocks.forEach(function (b) { all.push(b.e[i]); });

    // the grid, with its fixed patterns
    var n = ver * 4 + 17, mod = [], fix = [];
    for (i = 0; i < n; i++) { mod.push(new Array(n).fill(0)); fix.push(new Array(n).fill(0)); }
    var set = function (x, y, dark) { mod[y][x] = dark ? 1 : 0; fix[y][x] = 1; };
    for (i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    [[3, 3], [n - 4, 3], [3, n - 4]].forEach(function (c) {
      for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
        var x = c[0] + dx, y = c[1] + dy, dist = Math.max(Math.abs(dx), Math.abs(dy));
        if (x >= 0 && x < n && y >= 0 && y < n) set(x, y, dist !== 2 && dist !== 4);
      }
    });
    var al = ALIGN[ver];
    al.forEach(function (ax, a) {
      al.forEach(function (ay, b) {
        if ((a === 0 && b === 0) || (a === 0 && b === al.length - 1) || (a === al.length - 1 && b === 0)) return;
        for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) set(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
      });
    });
    var format = function (mask) {
      var d = mask, rem = d;                       // level M is 00, so the five data bits are the mask alone
      for (var k = 0; k < 10; k++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
      var f = ((d << 10) | rem) ^ 0x5412, bit = function (q) { return (f >>> q) & 1; };
      for (k = 0; k <= 5; k++) set(8, k, bit(k));
      set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
      for (k = 9; k < 15; k++) set(14 - k, 8, bit(k));
      for (k = 0; k < 8; k++) set(n - 1 - k, 8, bit(k));
      for (k = 8; k < 15; k++) set(8, n - 15 + k, bit(k));
      set(8, n - 8, 1);
    };
    format(0);
    if (ver >= 7) {
      var rem = ver;
      for (i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1F25);
      var vb = (ver << 12) | rem;
      for (i = 0; i < 18; i++) { var a = n - 11 + (i % 3), b = Math.floor(i / 3), on = (vb >>> i) & 1; set(a, b, on); set(b, a, on); }
    }

    // the data, laid in a zigzag from the bottom right
    var idx = 0;
    for (var right = n - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (var vert = 0; vert < n; vert++) {
        for (j = 0; j < 2; j++) {
          var x = right - j, up = ((right + 1) & 2) === 0, y = up ? n - 1 - vert : vert;
          if (!fix[y][x] && idx < all.length * 8) { mod[y][x] = (all[idx >>> 3] >>> (7 - (idx & 7))) & 1; idx++; }
        }
      }
    }

    // try the eight masks and keep the one that reads most easily
    var MASK = [
      function (x, y) { return (x + y) % 2 === 0; }, function (x, y) { return y % 2 === 0; },
      function (x, y) { return x % 3 === 0; }, function (x, y) { return (x + y) % 3 === 0; },
      function (x, y) { return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; },
      function (x, y) { return (x * y) % 2 + (x * y) % 3 === 0; },
      function (x, y) { return ((x * y) % 2 + (x * y) % 3) % 2 === 0; },
      function (x, y) { return ((x + y) % 2 + (x * y) % 3) % 2 === 0; },
    ];
    var flip = function (k) { for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) if (!fix[y][x] && MASK[k](x, y)) mod[y][x] ^= 1; };
    var score = function () {
      var p = 0, x, y, run, dark = 0, line = function (get) {
        for (var a = 0; a < n; a++) {
          run = 1;
          for (var b = 1; b < n; b++) {
            if (get(a, b) === get(a, b - 1)) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else run = 1;
          }
          for (b = 0; b + 10 < n; b++) {
            var w = "";
            for (var q = 0; q < 11; q++) w += get(a, b + q);
            if (w === "10111010000" || w === "00001011101") p += 40;
          }
        }
      };
      line(function (a, b) { return mod[a][b]; });
      line(function (a, b) { return mod[b][a]; });
      for (y = 0; y < n - 1; y++) for (x = 0; x < n - 1; x++) {
        var c = mod[y][x];
        if (c === mod[y][x + 1] && c === mod[y + 1][x] && c === mod[y + 1][x + 1]) p += 3;
      }
      for (y = 0; y < n; y++) for (x = 0; x < n; x++) dark += mod[y][x];
      return p + Math.floor(Math.abs(dark * 20 - n * n * 10) / (n * n)) * 10;
    };
    var best = 0, low = Infinity;
    for (var k = 0; k < 8; k++) {
      flip(k); format(k);
      var sc = score();
      if (sc < low) { low = sc; best = k; }
      flip(k);
    }
    flip(best); format(best);
    return mod;
  }

  function qrSvg(m) {
    var n = m.length, q = 4, d = "";
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) if (m[y][x]) d += "M" + (x + q) + " " + (y + q) + "h1v1h-1z";
    var size = n + 2 * q;
    return '<svg viewBox="0 0 ' + size + " " + size + '" role="img" aria-label="QR code for this article" shape-rendering="crispEdges">' +
      '<rect width="' + size + '" height="' + size + '" fill="#fff"/><path d="' + d + '" fill="#000"/></svg>';
  }
  window.__qr = qrMatrix; // lets the code be checked from the console
})();
