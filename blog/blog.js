/* Blog pages: the light/dark switch and the article lists drawn from posts.js. */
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

  var fmt = null;
  try { fmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }); } catch (e) { /* plain dates */ }
  function day(iso) {
    var d = new Date(iso + "T00:00:00Z");
    return fmt && !isNaN(d) ? fmt.format(d) : iso;
  }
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
})();
