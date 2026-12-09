/* ==========================================================================
   DeFi Library: search, filters and the list, drawn from papers.js.
   ========================================================================== */
(function () {
  "use strict";
  var doc = document, root = doc.documentElement, L = window.LIBRARY || { papers: [], journals: [], topics: [] };
  var $ = function (s) { return doc.querySelector(s); };
  var esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  var ARROW = '<svg class="ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 12 12 4M5.5 4H12v6.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var nice = function (n) { return Number(n).toLocaleString("en-GB"); };
  var fold = function (s) { return String(s || "").toLowerCase().normalize ? String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "") : String(s || "").toLowerCase(); };

  var J = {}, T = {};
  L.journals.forEach(function (j) { J[j.code] = j; });
  L.topics.forEach(function (t) { T[t.id] = t; });
  var papers = L.papers.map(function (p, i) {
    p.n = i;
    p.text = fold(p.t + " " + p.a.join(" ") + " " + (J[p.j] ? J[p.j].name + " " + p.j : "") + " " + p.y + " " + (p.k || []).map(function (k) { return T[k] ? T[k].name : ""; }).join(" "));
    return p;
  });

  var state = { q: "", field: "", journal: "", topic: "", year: 0, sort: "new" };
  var thisYear = +(/^(\d{4})/.exec(L.updated || "") || [0, new Date().getFullYear()])[1];

  function authors(a) {
    if (a.length <= 1) return a.join("");
    if (a.length === 2) return a[0] + " and " + a[1];
    return a.slice(0, -1).join(", ") + ", and " + a[a.length - 1];
  }
  function where(p) {
    var s = "<em>" + esc(J[p.j] ? J[p.j].name : p.j) + "</em>";
    if (p.v) s += " " + esc(p.v) + (p.i ? "(" + esc(p.i) + ")" : "") + (p.p ? ", " + esc(p.p) : "");
    else if (p.y >= thisYear - 1) s += ", in press";       // online ahead of print, no volume yet
    return s;
  }

  function matches(p) {
    if (state.field && (!J[p.j] || J[p.j].field !== state.field)) return false;
    if (state.journal && p.j !== state.journal) return false;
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

    fchips($("#fFields"), "field", [{ id: "Accounting", name: "Accounting" }, { id: "Finance", name: "Finance" }, { id: "Management", name: "Management" }],
      countBy("field", function (p) { return J[p.j] ? [J[p.j].field] : []; }), "All fields");
    var jr = L.journals.filter(function (j) { return !state.field || j.field === state.field; })
      .map(function (j) { return { id: j.code, name: j.name, label: j.code, title: j.name }; });
    fchips($("#fJournals"), "journal", jr, countBy("journal", function (p) { return [p.j]; }), "All journals");
    fchips($("#fTopics"), "topic", L.topics, countBy("topic", function (p) { return p.k || []; }), "All topics");

    $("#libCount").textContent = (list.length === papers.length ? nice(papers.length) + " papers"
      : nice(list.length) + " of " + nice(papers.length) + " papers") + (state.year ? " · " + state.year : "");
    $("#libReset").hidden = !(state.q || state.field || state.journal || state.topic || state.year);
    drawChart();

    var last = null;
    $("#libList").innerHTML = list.map(function (p) {
      var first = state.sort === "new" && p.y !== last;
      last = p.y;
      return '<li class="lp' + (first ? " lp--first" : "") + '">' +
        '<span class="lp__year">' + (state.sort !== "new" || first ? p.y : "") + "</span>" +
        '<div class="lp__main"><a class="lp__title" href="https://doi.org/' + esc(p.doi) + '" target="_blank" rel="noopener">' + esc(p.t) + ARROW + "</a>" +
        '<p class="lp__meta">' + esc(authors(p.a)) + '<span class="lp__sep">·</span>' + where(p) + "</p>" +
        '<p class="lp__tags"><span class="lp__j" title="' + esc(J[p.j] ? J[p.j].name : p.j) + '">' + esc(p.j) + "</span>" +
        (p.k || []).map(function (k) { return T[k] ? "<span>" + esc(T[k].name) + "</span>" : ""; }).join("") + "</p></div>" +
        '<span class="lp__cites">' + (p.c ? "<b>" + nice(p.c) + "</b> " + (p.c === 1 ? "citation" : "citations") : "") + "</span></li>";
    }).join("") || '<li class="lp lp--none">No paper matches. Try fewer words or clear the filters.</li>';
  }

  // the numbers under the title
  (function () {
    var years = papers.map(function (p) { return p.y; });
    var d = /^(\d{4})-(\d\d)-(\d\d)/.exec(L.updated || "");
    var set = function (id, v) { var el = $(id); if (el) el.textContent = v; };
    set("#sPapers", nice(papers.length));
    set("#sJournals", String(L.journals.length));
    set("#sYears", years.length ? Math.min.apply(null, years) + "–" + Math.max.apply(null, years) : "");
    set("#sUpdated", d ? +d[3] + " " + MONTHS[+d[2] - 1] + " " + d[1] : "");
  })();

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
  var Y0 = CHART_FROM, Y1 = Math.max.apply(null, papers.map(function (p) { return p.y; }).concat(CHART_FROM));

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

    var out = '<svg viewBox="0 0 ' + W + " " + H + '" width="' + W + '" height="' + H + '" role="group" aria-label="Papers per year, ' + Y0 + " to " + Y1 + '">';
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
        (c ? ' tabindex="0" role="button" aria-pressed="' + (state.year === y) + '" aria-label="' + y + ": " + c + (c === 1 ? " paper" : " papers") + '"' : ' aria-hidden="true"') + "/>";
    }
    plot.innerHTML = out + "</svg>";
    tipEl = doc.createElement("div");
    tipEl.className = "libchart__tip"; tipEl.hidden = true;
    plot.appendChild(tipEl);

    var filtered = state.q || state.field || state.journal || state.topic;
    $("#chartSub").textContent = (filtered ? "The " + nice(total) + (total === 1 ? " paper that matches" : " papers that match") + " the search and filters above, by year of publication."
      : "All " + nice(total) + " papers in the library, by year of publication.") + " Select a column to list that year.";
    var press = shown.filter(function (p) { return p.y === Y1 && !p.v; }).length, note = $("#chartNote");
    var early = shown.filter(function (p) { return p.y < Y0; }).length, lines = [];
    if (press) lines.push(Y1 + " includes " + press + (press === 1 ? " paper" : " papers") + " in press (online ahead of print).");
    if (early) lines.push(early + (early === 1 ? " paper" : " papers") + " from before " + Y0 + (early === 1 ? " is" : " are") + " in the list below and not in the chart.");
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
      b.textContent = c + (c === 1 ? " paper" : " papers"); sp.textContent = String(yr);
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
  draw();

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
