/* ==========================================================================
   danielrabetti.me — rendering and effects.
   Content comes from js/data.js; nothing here needs editing to update the site.
   ========================================================================== */
(function () {
  "use strict";

  var S = window.SITE;
  if (!S) return;

  var doc = document, root = doc.documentElement;
  // The home page and the CV page share this script, and each has only some of the sections.
  // BASE is the path back to the site's top folder ("" on the home page, "../" on the CV page).
  var BASE = root.getAttribute("data-base") || "";
  var $ = function (s, r) { return (r || doc).querySelector(s); };
  // the element, or a spare one when this page does not have it, so that filling it is harmless
  var $or = function (s) { return $(s) || doc.createElement("div"); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); };
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var pad = function (n) { return (n < 10 ? "0" : "") + n; };
  var esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  var EXT = 'target="_blank" rel="noopener"';
  var ARROW = '<svg class="ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 12 12 4M5.5 4H12v6.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  var ICONS = {
    Talk: '<path d="M8 1.5a2 2 0 0 0-2 2v4a2 2 0 0 0 4 0v-4a2 2 0 0 0-2-2ZM4 7.5a4 4 0 0 0 8 0M8 11.5v3M5.5 14.5h5"/>',
    Policy: '<path d="M2 6 8 2.5 14 6M3.2 6.5v6M6.4 6.5v6M9.6 6.5v6M12.8 6.5v6M2 13.5h12"/>',
    Press: '<path d="M2.5 3.5h9v9a1 1 0 0 0 2 0v-7h-2M4.5 6h5M4.5 8.5h5M4.5 11h3"/>',
    Award: '<path d="m8 1.8 1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.6l-3.8 2 .7-4.3-3.1-3 4.3-.6Z"/>',
    Panel: '<path d="M5.5 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM1.5 13c0-2.2 1.8-3.5 4-3.5s4 1.3 4 3.5M11 7a1.8 1.8 0 1 0 0-3.6M11.5 9.6c1.8.2 3 1.4 3 3.4"/>',
    Teaching: '<path d="M1.5 6 8 3l6.5 3L8 9 1.5 6ZM4 7.4v3.1c0 .9 1.8 2 4 2s4-1.1 4-2V7.4M14.5 6v4"/>',
    Paper: '<path d="M4 1.8h5.2L12.5 5v9.2h-8.5ZM9.2 1.8V5h3.3M6 8h4.5M6 10.5h4.5"/>',
  };

  /* ====================================================================
     1. Events: split upcoming / past, build the archive lists
     ==================================================================== */
  var now = new Date();
  var todayISO = now.getFullYear() + "-" + pad(now.getMonth() + 1) + "-" + pad(now.getDate());
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  var upcoming = S.events.upcoming
    .filter(function (e) { return e.end >= todayISO; })
    .sort(function (a, b) { return a.start < b.start ? -1 : a.start > b.start ? 1 : 0; });

  var moved = S.events.upcoming
    .filter(function (e) { return e.end < todayISO; })
    .sort(function (a, b) { return a.start < b.start ? 1 : -1; })
    .map(function (e) {
      return { y: +e.start.slice(0, 4), m: MONTHS[+e.start.slice(5, 7) - 1], t: e.t, city: e.city || null, country: e.country || null, role: e.role, url: e.url };
    });

  var ACAD = moved.concat(S.events.academic).sort(function (a, b) { return b.y - a.y; });
  var REG = S.events.regulators;
  var ALL = ACAD.concat(REG.filter(function (e) { return !e.dup; }));

  var place = function (e) {
    if (e.loc) return e.loc;
    if (e.city && e.country && e.city !== e.country) return e.city + ", " + e.country;
    return e.city || e.country || "";
  };

  // city totals for the globe
  var cityMap = {};
  ALL.forEach(function (e) {
    var xy = e.city && S.cities[e.city];
    if (!xy) return;
    (cityMap[e.city] = cityMap[e.city] || { name: e.city, n: 0, lat: xy[0], lon: xy[1] }).n++;
  });
  var cityList = Object.keys(cityMap).map(function (k) { return cityMap[k]; });

  /* ====================================================================
     2. Render content
     ==================================================================== */
  // marquee
  (function () {
    var items = S.marquee.map(function (m) { return "<li>" + esc(m) + "</li>"; }).join("");
    $or("#marquee").innerHTML = '<ul class="marquee__track">' + items + '</ul><ul class="marquee__track" aria-hidden="true">' + items + "</ul>";
  })();

  // research themes
  $or("#themes").innerHTML = S.themes.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("");

  // published papers, with journal chips that highlight their papers
  (function () {
    var box = $("#papers"), jbox = $("#journals");
    if (!box || !S.papers) return;
    var counts = {}, order = [];
    S.papers.forEach(function (p) { if (!counts[p.journal]) { counts[p.journal] = 0; order.push(p.journal); } counts[p.journal]++; });
    order.sort(function (a, b) { return counts[b] - counts[a]; });
    jbox.innerHTML = order.map(function (j) {
      return '<button type="button" class="jr" data-j="' + esc(j) + '">' + esc(j) + "<b>" + counts[j] + "</b></button>";
    }).join("");
    box.innerHTML = S.papers.map(function (p, i) {
      var inner = '<span class="paper__year">' + p.year + "</span>" +
        '<span class="paper__main"><span class="paper__title">' + esc(p.title) + "</span>" +
        '<span class="paper__meta"><em>' + esc(p.journal) + "</em>" + (p.coauthors ? "<span>with " + esc(p.coauthors) + "</span>" : "") + "</span>" +
        (p.notes && p.notes.length ? '<span class="paper__notes">' + p.notes.map(function (n) { return '<span class="badge">' + esc(n) + "</span>"; }).join("") + "</span>" : "") +
        "</span>" +
        (p.url ? '<svg class="paper__go" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 12 12 4M5.5 4H12v6.5" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg>' : "<span></span>");
      return '<li class="paper" data-j="' + esc(p.journal) + '" data-reveal style="--d:' + (i % 3) + '">' +
        (p.url ? '<a href="' + esc(p.url) + '" ' + EXT + ">" + inner + "</a>" : "<div>" + inner + "</div>") + "</li>";
    }).join("");
    var rows = $$(".paper", box);
    var mark = function (j) { rows.forEach(function (li) { li.classList.toggle("is-dim", !!j && li.dataset.j !== j); }); };
    $$(".jr", jbox).forEach(function (b) {
      b.addEventListener("pointerenter", function () { mark(b.dataset.j); });
      b.addEventListener("pointerleave", function () { mark(doc.activeElement && doc.activeElement.classList.contains("jr") ? doc.activeElement.dataset.j : null); });
      b.addEventListener("focus", function () { mark(b.dataset.j); });
      b.addEventListener("blur", function () { mark(null); });
    });
  })();

  // highlights
  // a card marked `archived: true` in data.js stays off the page
  $or("#bento").innerHTML = S.highlights.filter(function (h) { return !h.archived; }).map(function (h, i) {
    return '<article class="card' + (h.feature ? " card--feature" : "") + '" style="--span:' + (h.feature ? 12 : h.span || 4) + ";--d:" + (i % 3) + '" data-reveal>' +
      '<div class="card__top"><span class="card__kind"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[h.kind] || "") + "</svg>" + esc(h.kind) + " <span>" + esc(h.org) + '</span></span><span class="card__flags">' + (h.tag ? '<span class="badge badge--award">' + esc(h.tag) + "</span>" : "") + '<span class="card__n">' + pad(i + 1) + "</span></span></div>" +
      '<div><h3 class="card__title">' + esc(h.title) + '</h3><p class="card__note">' + esc(h.note) + "</p></div>" +
      '<div class="card__links">' + h.links.map(function (l) { return '<a class="pill" href="' + esc(l[1]) + '" ' + EXT + ">" + esc(l[0]) + ARROW + "</a>"; }).join("") + "</div>" +
      "</article>";
  }).join("");

  // press
  $or("#press").innerHTML = S.press.map(function (p, i) {
    return '<li data-reveal style="--d:' + (i % 4) + '"><a href="' + esc(p.url) + '" ' + EXT + ">" +
      '<span class="press__n">' + pad(i + 1) + "</span>" +
      '<span class="press__outlet">' + esc(p.outlet) + (p.kind ? "<em>" + esc(p.kind) + "</em>" : "") + "</span>" +
      '<span class="press__title">' + esc(p.title) + "</span>" +
      '<svg class="press__go" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 12 12 4M5.5 4H12v6.5" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
      "</a></li>";
  }).join("");

  // social, Chinese articles, coverage history
  $or("#social").innerHTML = S.social.map(function (s) {
    return '<li><p class="social__title">' + esc(s.title) + (s.note ? "<small>" + esc(s.note) + "</small>" : "") + "</p>" +
      '<div class="social__links">' + s.links.map(function (l) { return '<a class="pill" href="' + esc(l[1]) + '" ' + EXT + ">" + esc(l[0]) + ARROW + "</a>"; }).join("") + "</div></li>";
  }).join("");

  $or("#chinese").innerHTML = S.chinese.map(function (c) {
    return '<li><a class="social__title" href="' + esc(c.url) + '" ' + EXT + ">" + esc(c.title) + "</a></li>";
  }).join("");

  $or("#coverage").innerHTML = S.coverage.map(function (c) {
    return "<li>" + (c[1] ? '<a href="' + esc(c[1]) + '" ' + EXT + ">" + esc(c[0]) + "</a>" : "<span>" + esc(c[0]) + "</span>") + "</li>";
  }).join("");

  // upcoming events
  (function () {
    var box = $("#upcoming");
    if (!box) return;
    if (!upcoming.length) { box.innerHTML = '<li class="up__empty">New dates will be posted here.</li>'; return; }
    box.innerHTML = upcoming.map(function (e) {
      var a = e.start.split("-").map(Number), b = e.end.split("-").map(Number);
      var day = a[2] === b[2] && a[1] === b[1] ? String(a[2]) : a[2] + "–" + b[2];
      var mon = a[1] === b[1] ? MONTHS[a[1] - 1] + " " + a[0] : MONTHS[a[1] - 1] + "–" + MONTHS[b[1] - 1] + " " + b[0];
      var live = e.start <= todayISO && e.end >= todayISO;
      return '<li class="up"><div class="up__date"><b>' + day + "</b><span>" + mon + "</span></div>" +
        '<div><p class="up__title">' + esc(e.t) + '</p><p class="up__meta">' + esc(place(e)) +
        (e.role ? ' <span class="badge">' + esc(e.role) + "</span>" : "") +
        (live ? ' <span class="badge badge--now">Now</span>' : "") + "</p></div>" +
        (e.url ? '<a class="up__link" href="' + esc(e.url) + '" ' + EXT + ' aria-label="Event page: ' + esc(e.t) + '">' + ARROW + "</a>" : "<span></span>") +
        "</li>";
    }).join("");
  })();

  // recorded talks: a plain list with no pictures; the whole row plays the recording
  $or("#videos").innerHTML = S.videos.map(function (v) {
    return '<li><button class="vrow" type="button" data-id="' + esc(v.id) + '" data-start="' + (v.start || 0) + '" data-title="' + esc(v.title) +
      '" aria-label="Play the recording: ' + esc(v.title) + ", " + esc(v.venue) + ", " + v.year + '">' +
      '<span class="vrow__play"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.5v11l9-5.5Z" fill="currentColor"/></svg></span>' +
      '<span class="vrow__year">' + v.year + "</span>" +
      '<span class="vrow__title">' + esc(v.title) + "</span>" +
      '<span class="vrow__venue">' + esc(v.venue) + "</span></button></li>";
  }).join("");

  // working papers: the same rows as the published papers, without the year column
  (function () {
    var box = $("#workingList");
    if (!box || !S.workingPapers) return;
    box.innerHTML = S.workingPapers.map(function (p, i) {
      var tags = (p.awards || []).map(function (n) { return '<span class="badge badge--award">' + esc(n) + "</span>"; })
        .concat((p.notes || []).map(function (n) { return '<span class="badge">' + esc(n) + "</span>"; }));
      var inner = '<span class="paper__main"><span class="paper__title">' + esc(p.title) + "</span>" +
        (p.coauthors ? '<span class="paper__meta"><span>with ' + esc(p.coauthors) + "</span></span>" : "") +
        (tags.length ? '<span class="paper__notes">' + tags.join("") + "</span>" : "") + "</span>" +
        (p.url ? '<svg class="paper__go" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 12 12 4M5.5 4H12v6.5" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg>' : "<span></span>");
      // media articles on the paper sit under the row, outside its link
      var feat = (p.featured || []).map(function (f) {
        return '<a href="' + esc(f[1]) + '" ' + EXT + ">" + esc(f[0]) + "</a>" +
          (f[2] ? ' (<a href="' + esc(f[2][1]) + '" ' + EXT + ">" + esc(f[2][0]) + "</a>)" : "");
      });
      return '<li class="paper' + (feat.length ? " paper--featured" : "") + '" data-reveal style="--d:' + (i % 3) + '">' +
        (p.url ? '<a href="' + esc(p.url) + '" ' + EXT + ">" + inner + "</a>" : "<div>" + inner + "</div>") +
        (feat.length ? '<p class="paper__featured"><span class="paper__featured-label">Featured:</span> ' + feat.join(", ") + "</p>" : "") +
        "</li>";
    }).join("");
  })();

  // placements and honors theses
  (function () {
    var rows = function (list, verb) {
      return list.map(function (x, i) {
        return '<li class="place" data-reveal style="--d:' + (i % 3) + '">' +
        '<span class="place__year">' + esc(x.year) + "</span>" +
        '<span class="place__who"><b>' +
        (x.url ? '<a href="' + esc(x.url) + '" ' + EXT + ">" + esc(x.name) + "</a>" : esc(x.name)) +   // optional link to their page
        "</b><span>" + esc(x.from) + "</span></span>" +
        '<span class="place__to"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 8h11M9.5 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
        '<span class="sr">' + verb + ' </span><span><b>' + esc(x.to) + "</b><span>" + esc(x.role) + "</span></span></span></li>";
      }).join("");
    };
    // `verb` is read out by screen readers in place of the arrow
    if ($("#placeList") && S.placements) $("#placeList").innerHTML = rows(S.placements, "went to");
    if ($("#thesisList") && S.theses) $("#thesisList").innerHTML = rows(S.theses, "received the");
  })();

  // journey
  (function () {
    var J = S.journey;
    if (!$("#stories")) return;
    var flip = false, n = 0;
    var f = $("#feature");
    f.href = J.feature.url;
    f.innerHTML = '<span class="feature__label">Featured in ' + esc(J.feature.outlet) + "</span>" +
      '<span class="feature__title">' + esc(J.feature.title) + "</span>" +
      '<span class="feature__go">Read the feature' + ARROW + "</span>";
    // a story marked `archived: true` in data.js stays off the page
    $("#stories").innerHTML = J.stories.filter(function (s) { return !s.archived; }).map(function (s) {
      var cls = "story";
      if (s.wide) cls += " story--wide"; else { if (flip) cls += " story--flip"; flip = !flip; }
      var label = s.label || pad(++n);
      var ratio = parseFloat(s.ratio);
      if (ratio > 0) cls += " story--full";
      return '<article class="' + cls + '"' + (ratio > 0 ? ' style="--ar:' + ratio + '"' : "") + " data-reveal>" +
        '<div class="story__media"><img loading="lazy" src="' + esc(BASE + s.img) + '" alt="' + esc(s.alt || "") + '"></div>' +
        '<div class="story__copy">' + (s.wide ? "" : '<p class="story__n">' + esc(label) + "</p>") +
        '<h3 class="story__title">' + esc(s.title) + "</h3>" +
        (s.text ? '<p class="story__text">' + esc(s.text) + "</p>" : "") +
        (s.link ? '<a class="btn btn--line story__more" href="' + esc(s.link[0]) + '" ' + EXT + ">" + esc(s.link[1]) + ARROW + "</a>" : "") +
        "</div></article>";
    }).join("");
  })();

  $or("#updated").textContent = S.profile.updated;

  /* ====================================================================
     3. Talks archive (filters + search)
     ==================================================================== */
  var globe = null;
  (function () {
    var list = $("#archList"), count = $("#archCount"), yearsBox = $("#archYears"),
      more = $("#archMore"), search = $("#archSearch"), segs = $$(".seg button");
    if (!list) return;
    var years = [];
    ACAD.forEach(function (e) { if (years.indexOf(e.y) < 0) years.push(e.y); });
    var LIMIT = 40;
    var state = { view: "academic", year: String(years[0]), q: "", city: null, open: false };
    var norm = function (s) { return String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); };

    function rows() {
      var out;
      if (state.city) out = ALL.filter(function (e) { return e.city === state.city; });
      else if (state.view === "policy") out = REG;
      else if (state.year === "awards") out = ACAD.filter(function (e) { return e.award; });
      else if (state.year === "all") out = ACAD;
      else out = ACAD.filter(function (e) { return String(e.y) === state.year; });
      if (state.q) {
        var q = norm(state.q);
        out = out.filter(function (e) {
          return norm([e.t, e.city, e.country, e.loc, e.role, e.y, e.m, e.award ? "best paper award " + (e.award === true ? "" : e.award) : ""].filter(Boolean).join(" ")).indexOf(q) >= 0;
        });
      }
      return out;
    }

    function drawYears() {
      var html = "";
      if (state.city) {
        html = '<button type="button" class="yr yr--city" data-clear="1" aria-label="Clear city filter">' + esc(state.city) + " ×</button>";
      } else if (state.view === "academic") {
        var opts = [["all", "All years"]].concat(years.map(function (y) { return [String(y), String(y)]; })).concat([["awards", "★ Best paper awards"]]);
        html = opts.map(function (o) {
          return '<button type="button" class="yr" data-year="' + o[0] + '" aria-pressed="' + (state.year === o[0]) + '">' + o[1] + "</button>";
        }).join("");
      }
      yearsBox.innerHTML = html;
      yearsBox.hidden = !html;
    }

    function draw() {
      var r = rows(), shown = state.open ? r : r.slice(0, LIMIT);
      segs.forEach(function (b) { b.setAttribute("aria-pressed", String(!state.city && b.dataset.view === state.view)); });
      drawYears();
      var label = state.city ? "in " + state.city
        : state.view === "policy" ? "with regulators and industry"
        : state.year === "awards" ? "with a best paper award"
        : state.year === "all" ? "since " + years[years.length - 1]
        : "in " + state.year;
      count.textContent = r.length + (r.length === 1 ? " event " : " events ") + label + (state.q ? " matching “" + state.q + "”" : "");
      list.innerHTML = shown.length ? shown.map(function (e, i) {
        return '<li class="row" style="--i:' + i + '">' +
          '<span class="row__when"><b>' + e.y + "</b>" + (e.m ? " " + e.m : "") + "</span>" +
          '<span class="row__title">' + esc(e.t) +
          (e.role ? '<span class="badge">' + esc(e.role) + "</span>" : "") +
          (e.award ? '<span class="badge badge--award">★ ' + esc(e.award === true ? "Best paper award" : e.award) + "</span>" : "") + "</span>" +
          '<span class="row__loc">' + esc(place(e)) + "</span>" +
          (e.url ? '<a class="row__go" href="' + esc(e.url) + '" ' + EXT + ' aria-label="Event page: ' + esc(e.t) + '">' + ARROW + "</a>" : "<span></span>") +
          "</li>";
      }).join("") : '<li class="archlist__empty">No events match. Try another city or year.</li>';
      more.hidden = state.open || r.length <= LIMIT;
      more.textContent = "Show all " + r.length + " events";
    }

    segs.forEach(function (b) {
      b.addEventListener("click", function () {
        state.view = b.dataset.view; state.city = null; state.open = false;
        if (globe) globe.select(null);
        draw();
      });
    });
    yearsBox.addEventListener("click", function (ev) {
      var b = ev.target.closest("button");
      if (!b) return;
      if (b.dataset.clear) { state.city = null; if (globe) globe.select(null); }
      else state.year = b.dataset.year;
      state.open = false;
      draw();
    });
    search.addEventListener("input", function () {
      state.q = search.value.trim(); state.open = false;
      if (state.q && state.view === "academic" && !state.city) state.year = "all";
      draw();
    });
    more.addEventListener("click", function () { state.open = true; draw(); });

    draw();

    // called by the globe
    window.__selectCity = function (name) {
      state.city = name; state.open = false; state.q = ""; search.value = "";
      draw();
      if (name) $("#archive").scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    };
  })();

  /* ====================================================================
     5. Reveal on scroll
     ==================================================================== */
  (function () {
    var els = $$("[data-reveal]");
    var done = function (el) {
      el.classList.add("is-in");
      var d = parseFloat(getComputedStyle(el).getPropertyValue("--d")) || 0;
      // hand the element back to its own hover/transition styles once it has settled
      setTimeout(function () { el.removeAttribute("data-reveal"); el.classList.remove("is-in"); }, 1150 + d * 90);
    };
    if (reduce || !("IntersectionObserver" in window)) { els.forEach(function (el) { el.removeAttribute("data-reveal"); }); return; }
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (x) { if (x.isIntersecting) { done(x.target); io.unobserve(x.target); } });
    }, { threshold: 0.08, rootMargin: "0px 0px -6% 0px" });
    els.forEach(function (el) { io.observe(el); });
  })();

  /* ====================================================================
     6. Hero: letters, rotating word, clock, portrait tilt
     ==================================================================== */
  $$("[data-split]").forEach(function (el) {
    var text = el.textContent;
    el.setAttribute("aria-hidden", "true");
    el.innerHTML = text.split("").map(function (c, i) { return '<span class="ch" style="--i:' + i + '">' + esc(c) + "</span>"; }).join("");
  });

  (function () {
    var words = $$("#rotator span"), i = 0;
    if (reduce || words.length < 2) return;
    setInterval(function () {
      var cur = words[i];
      i = (i + 1) % words.length;
      var nxt = words[i];
      cur.classList.remove("is-on"); cur.classList.add("is-out");
      nxt.classList.remove("is-out"); nxt.classList.add("is-on");
      setTimeout(function () { cur.classList.remove("is-out"); }, 900);
    }, 2500);
  })();

  (function () {
    var el = $("#sgt");
    if (!el || !window.Intl) return;
    var f;
    try { f = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Singapore" }); } catch (e) { return; }
    var tick = function () { el.textContent = f.format(new Date()) + " SGT"; };
    tick(); setInterval(tick, 20000);
  })();

  (function () {
    var hero = $(".hero"), p = $("#portrait");
    if (!fine || reduce || !p) return;
    hero.addEventListener("pointermove", function (ev) {
      var r = hero.getBoundingClientRect();
      var nx = (ev.clientX - r.left) / r.width - 0.5, ny = (ev.clientY - r.top) / r.height - 0.5;
      p.style.setProperty("--ry", nx * 16 + "deg");
      p.style.setProperty("--rx", -ny * 13 + "deg");
    });
    hero.addEventListener("pointerleave", function () {
      ["--ry", "--rx"].forEach(function (k) { p.style.removeProperty(k); });
    });
  })();

  /* ====================================================================
     7. Hero background: a drifting ledger of blocks and transfers
     ==================================================================== */
  (function () {
    var canvas = $("#net");
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    var W = 0, H = 0, dpr = 1, nodes = [], pulses = [], raf = 0, running = false, last = 0, nextPulse = 0;
    var mouse = { x: -9999, y: -9999 };
    var LINK = 150, col;

    var readColors = function () {
      var cs = getComputedStyle(root);
      col = { text: cs.getPropertyValue("--rgb-text").trim(), accent: cs.getPropertyValue("--rgb-accent").trim() };
    };
    var make = function () {
      return { x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - 0.5) * 0.24, vy: (Math.random() - 0.5) * 0.24, s: 1.6 + Math.random() * 2.4, hollow: Math.random() < 0.35, flash: 0 };
    };
    var resize = function () {
      var r = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = r.width; H = r.height;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.round(clamp((W * H) / 14500, 26, 120));
      nodes = []; pulses = [];
      for (var i = 0; i < n; i++) nodes.push(make());
      if (!running) draw(performance.now());
    };
    var neighbour = function (a, not) {
      var c = [];
      for (var i = 0; i < nodes.length; i++) {
        var b = nodes[i];
        if (b === a || b === not) continue;
        var dx = a.x - b.x, dy = a.y - b.y;
        if (dx * dx + dy * dy < LINK * LINK) c.push(b);
      }
      return c.length ? c[(Math.random() * c.length) | 0] : null;
    };

    function draw(t) {
      var dt = Math.min(40, t - last || 16), k = dt / 16; last = t;
      ctx.clearRect(0, 0, W, H);
      var i, j, a, b, dx, dy, d2, d;

      for (i = 0; i < nodes.length; i++) {
        a = nodes[i];
        a.x += a.vx * k; a.y += a.vy * k;
        if (a.x < -20) a.x = W + 20; else if (a.x > W + 20) a.x = -20;
        if (a.y < -20) a.y = H + 20; else if (a.y > H + 20) a.y = -20;
        dx = mouse.x - a.x; dy = mouse.y - a.y; d2 = dx * dx + dy * dy;
        if (d2 < 48400 && d2 > 4) { d = Math.sqrt(d2); a.x += (dx / d) * 0.35 * (1 - d / 220) * k; a.y += (dy / d) * 0.35 * (1 - d / 220) * k; }
        a.flash *= 0.95;
      }

      ctx.lineWidth = 1;
      for (i = 0; i < nodes.length; i++) {
        a = nodes[i];
        for (j = i + 1; j < nodes.length; j++) {
          b = nodes[j]; dx = a.x - b.x; dy = a.y - b.y; d2 = dx * dx + dy * dy;
          if (d2 > LINK * LINK) continue;
          ctx.strokeStyle = "rgba(" + col.text + "," + (1 - Math.sqrt(d2) / LINK) * 0.2 + ")";
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
        dx = a.x - mouse.x; dy = a.y - mouse.y; d2 = dx * dx + dy * dy;
        if (d2 < 36100) {
          ctx.strokeStyle = "rgba(" + col.accent + "," + (1 - Math.sqrt(d2) / 190) * 0.6 + ")";
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
        }
      }

      // transfers hopping from block to block
      if (!reduce && t > nextPulse && nodes.length) {
        a = nodes[(Math.random() * nodes.length) | 0]; b = neighbour(a);
        if (b) pulses.push({ a: a, b: b, p: 0, hops: 2 + ((Math.random() * 4) | 0) });
        nextPulse = t + 380 + Math.random() * 700;
      }
      for (i = pulses.length - 1; i >= 0; i--) {
        var pu = pulses[i];
        pu.p += dt / 620;
        var e = pu.p > 1 ? 1 : pu.p, x = pu.a.x + (pu.b.x - pu.a.x) * e, y = pu.a.y + (pu.b.y - pu.a.y) * e;
        ctx.strokeStyle = "rgba(" + col.accent + ",.55)";
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(pu.a.x, pu.a.y); ctx.lineTo(x, y); ctx.stroke();
        ctx.fillStyle = "rgb(" + col.accent + ")";
        ctx.fillRect(x - 2, y - 2, 4, 4);
        if (pu.p >= 1) {
          pu.b.flash = 1;
          pulses.splice(i, 1);
          if (pu.hops > 0) { var c = neighbour(pu.b, pu.a); if (c) pulses.push({ a: pu.b, b: c, p: 0, hops: pu.hops - 1 }); }
        }
      }

      for (i = 0; i < nodes.length; i++) {
        a = nodes[i];
        var s = a.s + a.flash * 3;
        if (a.flash > 0.03) {
          ctx.fillStyle = "rgba(" + col.accent + "," + a.flash * 0.25 + ")";
          ctx.fillRect(a.x - s * 2.2, a.y - s * 2.2, s * 4.4, s * 4.4);
          ctx.fillStyle = "rgba(" + col.accent + "," + (0.5 + a.flash * 0.5) + ")";
          ctx.fillRect(a.x - s, a.y - s, s * 2, s * 2);
        } else if (a.hollow) {
          ctx.strokeStyle = "rgba(" + col.text + ",.42)"; ctx.lineWidth = 1;
          ctx.strokeRect(a.x - s, a.y - s, s * 2, s * 2);
        } else {
          ctx.fillStyle = "rgba(" + col.text + ",.5)";
          ctx.fillRect(a.x - s, a.y - s, s * 2, s * 2);
        }
      }
    }

    var frame = function (t) { if (!running) return; draw(t); raf = requestAnimationFrame(frame); };
    var start = function () { if (running || reduce) return; running = true; last = performance.now(); raf = requestAnimationFrame(frame); };
    var stop = function () { running = false; cancelAnimationFrame(raf); };

    readColors(); resize();
    var hero = $(".hero"), onScreen = true;
    hero.addEventListener("pointermove", function (ev) { var r = canvas.getBoundingClientRect(); mouse.x = ev.clientX - r.left; mouse.y = ev.clientY - r.top; });
    hero.addEventListener("pointerleave", function () { mouse.x = mouse.y = -9999; });
    window.addEventListener("resize", resize);
    doc.addEventListener("themechange", function () { readColors(); if (!running) draw(performance.now()); });
    doc.addEventListener("visibilitychange", function () { if (doc.hidden) stop(); else if (onScreen) start(); });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) { onScreen = en[0].isIntersecting; if (onScreen) start(); else stop(); }).observe(hero);
    } else start();
  })();

  /* ====================================================================
     8. Scroll-linked: progress bar, nav, statement words, photo parallax
     ==================================================================== */
  (function () {
    var bar = $("#progress"), nav = $("#nav"), st = $("#statement");
    var words = [];
    if (st && !reduce) {
      st.innerHTML = st.textContent.trim().split(/\s+/).map(function (w) { return '<span class="w">' + esc(w) + "</span>"; }).join(" ");
      words = $$(".w", st);
    }
    var photos = reduce ? [] : $$(".story__media img");
    var lastY = window.scrollY, ticking = false;

    function update() {
      ticking = false;
      var y = window.scrollY, vh = window.innerHeight;
      var max = doc.documentElement.scrollHeight - vh;
      bar.style.transform = "scaleX(" + (max > 0 ? clamp(y / max, 0, 1) : 0) + ")";

      nav.classList.toggle("is-scrolled", y > 30);
      if (!root.classList.contains("menu-open")) {
        if (y > lastY + 4 && y > 400) nav.classList.add("is-hidden");
        else if (y < lastY - 4 || y <= 400) nav.classList.remove("is-hidden");
      }
      lastY = y;

      if (words.length) {
        var r = st.getBoundingClientRect();
        var p = clamp((vh * 0.9 - r.top) / (r.height + vh * 0.2), 0, 1), n = Math.ceil(p * words.length * 1.04);
        for (var i = 0; i < words.length; i++) words[i].classList.toggle("on", i < n);
      }

      for (var j = 0; j < photos.length; j++) {
        var box = photos[j].parentNode.getBoundingClientRect();
        if (box.bottom < -100 || box.top > vh + 100) continue;
        var off = (box.top + box.height / 2 - vh / 2) / vh;
        photos[j].style.setProperty("--py", clamp(-off * box.height * 0.16, -box.height * 0.085, box.height * 0.085).toFixed(1) + "px");
      }
    }
    var onScroll = function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    update();
  })();

  /* ====================================================================
     9. Small interactions
     ==================================================================== */
  // active nav link
  (function () {
    var links = $$("#navLinks a"), map = {};
    links.forEach(function (a) { map[a.getAttribute("href").slice(1)] = a; });
    if (!("IntersectionObserver" in window)) return;
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (x) {
        if (!x.isIntersecting) return;
        links.forEach(function (a) { a.classList.remove("is-active"); });
        if (map[x.target.id]) map[x.target.id].classList.add("is-active");
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    $$("main section[id], header[id]").forEach(function (s) { io.observe(s); });
  })();

  // magnetic buttons and card spotlight
  if (fine && !reduce) {
    $$(".magnetic").forEach(function (el) {
      var k = parseFloat(el.dataset.strength) || 0.28;
      el.addEventListener("pointermove", function (ev) {
        var r = el.getBoundingClientRect();
        el.style.transform = "translate(" + (ev.clientX - r.left - r.width / 2) * k + "px," + (ev.clientY - r.top - r.height / 2) * k * 1.3 + "px)";
      });
      el.addEventListener("pointerleave", function () { el.style.transform = ""; });
    });
  }
  $$(".card").forEach(function (card) {
    card.addEventListener("pointermove", function (ev) {
      var r = card.getBoundingClientRect();
      card.style.setProperty("--mx", ev.clientX - r.left + "px");
      card.style.setProperty("--my", ev.clientY - r.top + "px");
    });
  });

  // theme
  (function () {
    var btn = $("#themeBtn"), meta = $('meta[name="theme-color"]');
    var apply = function (t) {
      root.dataset.theme = t;
      if (meta) meta.content = t === "light" ? "#f3eee4" : "#0a0c10";
      doc.dispatchEvent(new CustomEvent("themechange"));
    };
    if (meta) meta.content = root.dataset.theme === "light" ? "#f3eee4" : "#0a0c10";
    btn.addEventListener("click", function () {
      var t = root.dataset.theme === "light" ? "dark" : "light";
      apply(t);
      try { localStorage.setItem("theme", t); } catch (e) {}
    });
  })();

  // mobile menu
  (function () {
    var btn = $("#menuBtn"), menu = $("#menu"), timer;
    var set = function (open) {
      clearTimeout(timer);
      btn.setAttribute("aria-expanded", String(open));
      btn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      if (open) { menu.hidden = false; requestAnimationFrame(function () { root.classList.add("menu-open"); }); doc.body.style.overflow = "hidden"; }
      else { root.classList.remove("menu-open"); doc.body.style.overflow = ""; timer = setTimeout(function () { menu.hidden = true; }, 420); }
    };
    btn.addEventListener("click", function () { set(!root.classList.contains("menu-open")); });
    menu.addEventListener("click", function (ev) { if (ev.target.closest("a")) set(false); });
    doc.addEventListener("keydown", function (ev) { if (ev.key === "Escape" && root.classList.contains("menu-open")) set(false); });
    window.addEventListener("resize", function () { if (window.innerWidth > 860 && root.classList.contains("menu-open")) set(false); });
  })();

  // recorded talks: the player
  (function () {
    var box = $("#videos"), lb = $("#lightbox"), frame = $("#lightboxFrame");
    if (!box || !lb) return;
    var close = function () { frame.innerHTML = ""; if (lb.open) lb.close(); };
    box.addEventListener("click", function (ev) {
      var b = ev.target.closest("button[data-id]");
      if (!b) return;
      var id = b.dataset.id, start = +b.dataset.start || 0;
      var src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(id) + "?autoplay=1&rel=0" + (start ? "&start=" + start : "");
      if (!lb.showModal) { window.open("https://www.youtube.com/watch?v=" + encodeURIComponent(id) + (start ? "&t=" + start + "s" : ""), "_blank", "noopener"); return; }
      frame.innerHTML = '<iframe src="' + src + '" title="' + esc(b.dataset.title) + '" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin"></iframe>';
      lb.showModal();
    });
    $("#lightboxClose").addEventListener("click", close);
    lb.addEventListener("click", function (ev) { if (ev.target === lb) close(); });
    lb.addEventListener("close", function () { frame.innerHTML = ""; });
  })();

  /* ====================================================================
     10. Globe
     ==================================================================== */
  (function () {
    var canvas = $("#globe");
    if (!canvas || !window.initGlobe) return;
    globe = window.initGlobe(canvas, {
      cities: cityList,
      home: S.home,
      tip: $("#globeTip"),
      onSelect: function (name) { if (window.__selectCity) window.__selectCity(name); },
    });
  })();

  /* ====================================================================
     11. Singapore, right now (live map)
     ==================================================================== */
  if (window.initSgMap) window.__sgmap = window.initSgMap($("#sgnow"));
})();
