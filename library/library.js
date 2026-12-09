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

  var state = { q: "", field: "", journal: "", topic: "", sort: "new" };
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

    $("#libCount").textContent = list.length === papers.length ? nice(papers.length) + " papers"
      : nice(list.length) + " of " + nice(papers.length) + " papers";
    $("#libReset").hidden = !(state.q || state.field || state.journal || state.topic);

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
  $("#libReset").addEventListener("click", function () { state.q = state.field = state.journal = state.topic = ""; search.value = ""; draw(); });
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
