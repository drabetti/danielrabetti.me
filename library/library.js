/* ==========================================================================
   DeFi Library: search, filters, chart and list, drawn from papers.js and working.js.
   ========================================================================== */
(function () {
  "use strict";
  var doc = document, root = doc.documentElement;
  var $ = function (s) { return doc.querySelector(s); };
  var esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  var ARROW = '<svg class="ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 12 12 4M5.5 4H12v6.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var nice = function (n) { return Number(n).toLocaleString("en-GB"); };
  var fold = function (s) { return String(s || "").toLowerCase().normalize ? String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "") : String(s || "").toLowerCase(); };

  /* Two lists share this page and never mix: "pub", the published papers (papers.js), and "wp",
     the working papers (working.js). A list has journals (for "wp": its sources, NBER and SSRN),
     topics and papers; a paper's `js` holds the codes of the journals or sources it belongs to. */
  function prepare(L, kind) {
    L = L || {};
    var set = { kind: kind, L: L, J: {}, T: {}, journals: (kind === "wp" ? L.sources : L.journals) || [], topics: L.topics || [] };
    set.journals.forEach(function (j) { set.J[j.code] = j; });
    set.topics.forEach(function (t) { set.T[t.id] = t; });
    set.papers = (L.papers || []).map(function (p, i) {
      p.n = i;
      p.js = kind === "wp" ? (p.s || []) : [p.j];
      p.text = fold(p.t + " " + p.a.join(" ") + " " + p.js.map(function (c) { return (set.J[c] ? set.J[c].name + " " : "") + c; }).join(" ") + " " + p.y + " " +
        (p.k || []).map(function (k) { return set.T[k] ? set.T[k].name : ""; }).join(" ") + (p.l && p.l.NBER ? " " + p.l.NBER.split("/").pop() : ""));
      return p;
    });
    set.thisYear = +(/^(\d{4})/.exec(L.updated || "") || [0, new Date().getFullYear()])[1];
    return set;
  }
  var SETS = { pub: prepare(window.LIBRARY, "pub"), wp: prepare(window.LIBRARY_WP, "wp") };
  var WORDS = {
    pub: { one: "paper", many: "papers", stat: "Published papers", sources: "Journals", label: "Journal", all: "All journals",
      chart: "Papers per year", by: "by year of publication", search: "Search by title, author, journal or year" },
    wp: { one: "working paper", many: "working papers", stat: "Working papers", sources: "Sources", label: "Source", all: "All sources",
      chart: "Working papers per year", by: "by the year they were posted", search: "Search by title, author, source or year" }
  };
  var S = SETS.pub, TXT = WORDS.pub, J = S.J, T = S.T, papers = S.papers;      // the list on screen

  var state = { q: "", field: "", journal: "", topic: "", year: 0, sort: "new" };

  function authors(a) {
    if (a.length > 6) return a.slice(0, 3).join(", ") + ", and " + (a.length - 3) + " others";
    if (a.length <= 1) return a.join("");
    if (a.length === 2) return a[0] + " and " + a[1];
    return a.slice(0, -1).join(", ") + ", and " + a[a.length - 1];
  }
  var doiLink = function (doi, text) { return '<a href="https://doi.org/' + esc(doi) + '" target="_blank" rel="noopener">' + text + "</a>"; };
  function where(p) {
    if (S.kind === "wp") {
      var out = [];
      if (p.l.NBER) out.push(doiLink(p.l.NBER, "<em>NBER Working Paper</em> " + esc(p.l.NBER.split("/").pop().replace(/^w/, ""))));
      if (p.l.SSRN) out.push(doiLink(p.l.SSRN, "<em>SSRN</em> " + esc(p.l.SSRN.split(".").pop())));
      return out.join('<span class="lp__sep">·</span>');
    }
    var s = "<em>" + esc(J[p.j] ? J[p.j].name : p.j) + "</em>";
    if (p.v) s += " " + esc(p.v) + (p.i ? "(" + esc(p.i) + ")" : "") + (p.p ? ", " + esc(p.p) : "");
    else if (p.y >= S.thisYear - 1) s += ", in press";       // online ahead of print, no volume yet
    return s;
  }

  function matches(p) {
    if (state.field && (!J[p.j] || J[p.j].field !== state.field)) return false;
    if (state.journal && p.js.indexOf(state.journal) < 0) return false;
    if (state.topic && (p.k || []).indexOf(state.topic) < 0) return false;
    if (state.year && p.y !== state.year) return false;
    if (state.q) {
      var words = fold(state.q).split(/\s+/).filter(Boolean);
      for (var i = 0; i < words.length; i++) if (p.text.indexOf(words[i]) < 0) return false;
    }
    return true;
  }

  // fchips show how many papers each choice would give with the other filters as they are
  function countBy(key, fn) {
    var saved = state[key], out = {};
    state[key] = "";
    papers.forEach(function (p) { if (matches(p)) fn(p).forEach(function (v) { out[v] = (out[v] || 0) + 1; }); });
    state[key] = saved;
    return out;
  }

  function fchips(box, key, items, counts, allLabel) {
    var total = 0;
    Object.keys(counts).forEach(function (k) { total += counts[k]; });
    var html = '<button type="button" class="fchip' + (state[key] ? "" : " is-on") + '" data-v="">' + esc(allLabel) + "</button>";
    items.forEach(function (it) {
      var n = counts[it.id] || 0;
      if (!n && state[key] !== it.id) return;
      html += '<button type="button" class="fchip' + (state[key] === it.id ? " is-on" : "") + '" data-v="' + esc(it.id) + '" title="' + esc(it.title || it.name) + '">' +
        esc(it.label || it.name) + "<b>" + n + "</b></button>";
    });
    box.innerHTML = html;
    Array.prototype.forEach.call(box.querySelectorAll(".fchip"), function (b) {
      b.addEventListener("click", function () { state[key] = b.getAttribute("data-v"); if (key === "field") state.journal = ""; draw(); });
    });
  }

  function draw() {
    var list = papers.filter(matches);
    list.sort(state.sort === "cited" ? function (a, b) { return (b.c || 0) - (a.c || 0) || b.y - a.y; }
      : state.sort === "title" ? function (a, b) { return a.t.localeCompare(b.t); }
        : function (a, b) { return (b.d || "").localeCompare(a.d || "") || b.y - a.y || a.t.localeCompare(b.t); });

    if (S.kind === "pub") {
      fchips($("#fFields"), "field", [{ id: "Accounting", name: "Accounting" }, { id: "Finance", name: "Finance" }, { id: "Management", name: "Management" }],
        countBy("field", function (p) { return J[p.j] ? [J[p.j].field] : []; }), "All fields");
    }
    var jr = S.journals.filter(function (j) { return !state.field || j.field === state.field; })
      .map(function (j) { return { id: j.code, name: j.name, label: j.code, title: j.name }; });
    fchips($("#fJournals"), "journal", jr, countBy("journal", function (p) { return p.js; }), TXT.all);
    fchips($("#fTopics"), "topic", S.topics, countBy("topic", function (p) { return p.k || []; }), "All topics");

    $("#libCount").textContent = (list.length === papers.length ? nice(papers.length) + " " + TXT.many
      : nice(list.length) + " of " + nice(papers.length) + " " + TXT.many) + (state.year ? " · " + state.year : "");
    $("#libReset").hidden = !(state.q || state.field || state.journal || state.topic || state.year);
    drawChart();

    var last = null;
    $("#libList").innerHTML = list.map(function (p) {
      var first = state.sort === "new" && p.y !== last;
      last = p.y;
      var link = S.kind === "wp" ? (p.l.NBER || p.l.SSRN) : p.doi;
      var tags = p.js.map(function (c) { return '<span class="lp__j" title="' + esc(J[c] ? J[c].name : c) + '">' + esc(c) + "</span>"; }).join("") +
        (p.k || []).map(function (k) { return T[k] ? "<span>" + esc(T[k].name) + "</span>" : ""; }).join("");
      // a working paper that has since appeared in one of the library's journals points to that version
      if (p.pub) tags += '<a class="lp__pub" href="https://doi.org/' + esc(p.pub.doi) + '" target="_blank" rel="noopener">Published in ' + esc(p.pub.j) + ", " + esc(p.pub.y) + "</a>";
      return '<li class="lp' + (first ? " lp--first" : "") + '">' +
        '<span class="lp__year">' + (state.sort !== "new" || first ? p.y : "") + "</span>" +
        '<div class="lp__main"><a class="lp__title" href="https://doi.org/' + esc(link) + '" target="_blank" rel="noopener">' + esc(p.t) + ARROW + "</a>" +
        '<p class="lp__meta">' + esc(authors(p.a)) + '<span class="lp__sep">·</span>' + where(p) + "</p>" +
        '<p class="lp__tags">' + tags + "</p></div>" +
        '<span class="lp__cites">' + (p.c ? "<b>" + nice(p.c) + "</b> " + (p.c === 1 ? "citation" : "citations") : "") + "</span></li>";
    }).join("") || '<li class="lp lp--none">No paper matches. Try fewer words or clear the filters.</li>';
  }

  // the numbers under the title belong to the list on screen
  function drawStats() {
    var years = papers.map(function (p) { return p.y; });
    var d = /^(\d{4})-(\d\d)-(\d\d)/.exec(S.L.updated || "");
    var set = function (id, v) { var el = $(id); if (el) el.textContent = v; };
    set("#sPapers", nice(papers.length));
    set("#sPapersL", TXT.stat);
    set("#sJournals", String(S.journals.length));
    set("#sJournalsL", TXT.sources);
    set("#sYears", years.length ? Math.min.apply(null, years) + "–" + Math.max.apply(null, years) : "");
    set("#sUpdated", d ? +d[3] + " " + MONTHS[+d[2] - 1] + " " + d[1] : "");
  }

  // switch between the published papers and the working papers
  var viewBtns = Array.prototype.slice.call(doc.querySelectorAll("[data-view]"));
  function show(kind, quiet) {
    if (!SETS[kind] || !SETS[kind].papers.length) kind = "pub";
    S = SETS[kind]; TXT = WORDS[kind]; J = S.J; T = S.T; papers = S.papers;
    state.q = state.field = state.journal = state.topic = ""; state.year = 0;
    var box = $("#libSearch");
    if (box) { box.value = ""; box.placeholder = TXT.search; }
    viewBtns.forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-view") === kind)); });
    var g = $("#gFields"); if (g) g.hidden = kind !== "pub";
    var l = $("#lJournals"); if (l) l.textContent = TXT.label;
    var t = $("#chartTitle"); if (t) t.textContent = TXT.chart;
    root.setAttribute("data-list", kind);
    Y1 = Math.max.apply(null, papers.map(function (p) { return p.y; }).concat(CHART_FROM));
    drawStats();
    draw();
    if (!quiet && window.history && history.replaceState) history.replaceState(null, "", kind === "wp" ? "#working-papers" : location.pathname + location.search);
  }
  viewBtns.forEach(function (b) {
    var n = SETS[b.getAttribute("data-view")], c = b.querySelector("b");
    if (c && n) c.textContent = nice(n.papers.length);
    if (n && !n.papers.length) b.hidden = true;
    b.addEventListener("click", function () { show(b.getAttribute("data-view")); });
  });

  var search = $("#libSearch"), timer;
  search.addEventListener("input", function () { clearTimeout(timer); timer = setTimeout(function () { state.q = search.value.trim(); draw(); }, 120); });
  $("#libSort").addEventListener("change", function (ev) { state.sort = ev.target.value; draw(); });
  $("#libReset").addEventListener("click", function () { state.q = state.field = state.journal = state.topic = ""; state.year = 0; search.value = ""; draw(); });

  /* ---- papers per year ----------------------------------------------------
     One column per year for the papers that match the search and the filters.
     The year picked on the chart is not applied to the chart itself, so every
     year stays in view and the picked one stands out. The chart starts in CHART_FROM;
     a paper from an earlier year stays in the list and is counted in the note under the chart. */
  var CHART_FROM = 2013;
  var plot = $("#chartPlot"), tipEl = null;
  var Y0 = CHART_FROM, Y1 = CHART_FROM;      // Y1, the last year, is set by show()

  function drawChart() {
    if (!plot || !papers.length) return;
    var saved = state.year;
    state.year = 0;
    var shown = papers.filter(matches);
    state.year = saved;

    var counts = {}, max = 0, y, total = shown.length;
    shown.forEach(function (p) { counts[p.y] = (counts[p.y] || 0) + 1; });
    for (y = Y0; y <= Y1; y++) max = Math.max(max, counts[y] || 0);

    var W = Math.max(280, plot.clientWidth), small = W < 560, H = small ? 190 : 230;
    var m = { l: 30, r: 6, t: 24, b: 26 }, n = Y1 - Y0 + 1;
    var band = (W - m.l - m.r) / n, colW = Math.max(3, Math.min(24, band - Math.max(2, band * 0.34)));
    var step = max <= 5 ? 1 : max <= 12 ? 2 : max <= 25 ? 5 : max <= 60 ? 10 : 20;
    var top = Math.max(step, Math.ceil(max / step) * step), base = H - m.b;
    var yOf = function (v) { return base - (v / top) * (base - m.t); };
    var xOf = function (yr) { return m.l + (yr - Y0) * band + band / 2; };

    var out = '<svg viewBox="0 0 ' + W + " " + H + '" width="' + W + '" height="' + H + '" role="group" aria-label="' + TXT.chart + ", " + Y0 + " to " + Y1 + '">';
    for (var t = 0; t <= top; t += step) {
      out += '<line class="lc-grid' + (t === 0 ? " lc-base" : "") + '" x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + yOf(t).toFixed(1) + '" y2="' + yOf(t).toFixed(1) + '"/>' +
        '<text class="lc-tick" x="' + (m.l - 8) + '" y="' + (yOf(t) + 3.5).toFixed(1) + '" text-anchor="end">' + t + "</text>";
    }
    var every = Math.max(1, Math.ceil(34 / band)), peak = Y0;
    for (y = Y0; y <= Y1; y++) if ((counts[y] || 0) > (counts[peak] || 0)) peak = y;
    for (y = Y0; y <= Y1; y++) {
      var c = counts[y] || 0, x = xOf(y), x0 = x - colW / 2, yy = yOf(c), r = Math.min(4, colW / 2, base - yy);
      if ((Y1 - y) % every === 0) out += '<text class="lc-tick" x="' + x.toFixed(1) + '" y="' + (base + 17) + '" text-anchor="middle">' + y + "</text>";
      if (c) {
        out += '<path class="lc-col' + (state.year && state.year !== y ? " is-dim" : "") + '" data-y="' + y + '" d="M' + x0.toFixed(1) + " " + base + "V" + (yy + r).toFixed(1) +
          "Q" + x0.toFixed(1) + " " + yy.toFixed(1) + " " + (x0 + r).toFixed(1) + " " + yy.toFixed(1) + "H" + (x0 + colW - r).toFixed(1) +
          "Q" + (x0 + colW).toFixed(1) + " " + yy.toFixed(1) + " " + (x0 + colW).toFixed(1) + " " + (yy + r).toFixed(1) + "V" + base + 'Z"/>';
        // a number only on the tallest column, the latest year and the picked year
        if (y === peak || y === Y1 || y === state.year) out += '<text class="lc-val" x="' + x.toFixed(1) + '" y="' + (yy - 6).toFixed(1) + '" text-anchor="middle">' + c + "</text>";
      }
      // the whole band is the target, for the pointer and the keyboard
      out += '<rect class="lc-hit" data-y="' + y + '" data-c="' + c + '" x="' + (x - band / 2).toFixed(1) + '" y="' + m.t + '" width="' + band.toFixed(1) + '" height="' + (base - m.t + 22) + '"' +
        (c ? ' tabindex="0" role="button" aria-pressed="' + (state.year === y) + '" aria-label="' + y + ": " + c + " " + (c === 1 ? TXT.one : TXT.many) + '"' : ' aria-hidden="true"') + "/>";
    }
    plot.innerHTML = out + "</svg>";
    tipEl = doc.createElement("div");
    tipEl.className = "libchart__tip"; tipEl.hidden = true;
    plot.appendChild(tipEl);

    var filtered = state.q || state.field || state.journal || state.topic;
    $("#chartSub").textContent = (filtered ? "The " + nice(total) + " " + (total === 1 ? TXT.one + " that matches" : TXT.many + " that match") + " the search and filters above, " + TXT.by + "."
      : "All " + nice(total) + " " + TXT.many + " in the library, " + TXT.by + ".") + " Select a column to list that year.";
    var press = S.kind === "pub" ? shown.filter(function (p) { return p.y === Y1 && !p.v; }).length : 0, note = $("#chartNote");
    var early = shown.filter(function (p) { return p.y < Y0; }).length, lines = [];
    if (press) lines.push(Y1 + " includes " + press + (press === 1 ? " paper" : " papers") + " in press (online ahead of print).");
    if (early) lines.push(early + (early === 1 ? " paper" : " papers") + " from before " + Y0 + (early === 1 ? " is" : " are") + " in the list below and not in the chart.");
    // the citation bar holds recent SSRN papers back: say so, or the last columns read as a decline
    if (S.kind === "wp") lines.push("SSRN papers enter the list once they have been cited " + (S.L.minCites || 25) + " times, so the recent years are still filling in.");
    note.hidden = !lines.length;
    note.textContent = lines.join(" ");

    var rows = "";
    for (y = Y1; y >= Y0; y--) if (counts[y]) rows += "<tr><td>" + y + "</td><td>" + counts[y] + "</td></tr>";
    $("#chartTable").innerHTML = "<thead><tr><th>Year</th><th>Papers</th></tr></thead><tbody>" + (rows || '<tr><td colspan="2">No papers match.</td></tr>') + "</tbody>";
  }

  if (plot) {
    var showTip = function (hit) {
      var yr = +hit.getAttribute("data-y"), c = +hit.getAttribute("data-c");
      var b = doc.createElement("b"), sp = doc.createElement("span");
      b.textContent = c + " " + (c === 1 ? TXT.one : TXT.many); sp.textContent = String(yr);
      tipEl.textContent = ""; tipEl.appendChild(b); tipEl.appendChild(sp); tipEl.hidden = false;
      var box = hit.getBoundingClientRect(), host = plot.getBoundingClientRect(), col = plot.querySelector('.lc-col[data-y="' + yr + '"]');
      var half = tipEl.offsetWidth / 2 + 2, cx = box.left - host.left + box.width / 2;
      tipEl.style.left = Math.min(Math.max(cx, half), host.width - half) + "px";
      tipEl.style.top = ((col ? col.getBoundingClientRect().top : box.bottom - 40) - host.top - 8) + "px";
      Array.prototype.forEach.call(plot.querySelectorAll(".lc-col"), function (el) { el.classList.toggle("is-hot", el === col); });
    };
    var hideTip = function () {
      if (tipEl) tipEl.hidden = true;
      Array.prototype.forEach.call(plot.querySelectorAll(".lc-col.is-hot"), function (el) { el.classList.remove("is-hot"); });
    };
    var pick = function (hit) {
      var yr = +hit.getAttribute("data-y");
      if (!+hit.getAttribute("data-c")) return;
      state.year = state.year === yr ? 0 : yr;
      draw();
      var again = plot.querySelector('.lc-hit[data-y="' + yr + '"]');
      if (again && doc.activeElement === doc.body) again.focus({ preventScroll: true });
    };
    plot.addEventListener("pointermove", function (ev) { var h = ev.target.closest && ev.target.closest(".lc-hit"); if (h) showTip(h); else hideTip(); });
    plot.addEventListener("pointerleave", hideTip);
    plot.addEventListener("focusin", function (ev) { if (ev.target.classList && ev.target.classList.contains("lc-hit")) showTip(ev.target); });
    plot.addEventListener("focusout", hideTip);
    plot.addEventListener("click", function (ev) { var h = ev.target.closest && ev.target.closest(".lc-hit"); if (h) pick(h); });
    plot.addEventListener("keydown", function (ev) {
      if ((ev.key === "Enter" || ev.key === " ") && ev.target.classList && ev.target.classList.contains("lc-hit")) { ev.preventDefault(); pick(ev.target); }
    });
    var wide = plot.clientWidth, again;
    window.addEventListener("resize", function () {
      clearTimeout(again);
      again = setTimeout(function () { if (plot.clientWidth !== wide) { wide = plot.clientWidth; drawChart(); } }, 120);
    });
  }
  // open on the working papers when the address says so (library/#working-papers)
  show(location.hash === "#working-papers" ? "wp" : "pub", true);
  window.addEventListener("hashchange", function () { show(location.hash === "#working-papers" ? "wp" : "pub", true); });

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
