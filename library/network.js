/* ==========================================================================
   DeFi Library: the DeFi Network, the co-author network of the published papers
   (papers.js), drawn on a canvas beside the title.

   Each author is a node; two authors are linked when they wrote a paper together,
   and the line is thicker for each further paper. A node's colour is the field of
   most of the author's papers (a tie goes to the field with more citations), unless
   the author has stated a field (LIBRARY.fields, set in curation.json). Its
   size shows the measure picked: co-authors (the number of distinct co-authors),
   papers, or bridging (betweenness centrality: how often the author lies on the
   shortest path between two other authors, scaled so the top author scores 100).

   The layout is a force simulation written here (no library): linked authors pull
   together, all authors push apart, and a weak pull to the centre keeps the
   separate groups in view. It runs for a few seconds and then rests.

   It talks to library.js through two events on the document:
     "library:drawn"   library.js has drawn the list; detail = { kind, author, match }
     "library:author"  pick an author for the list (detail = { name }, "" to clear)
   ========================================================================== */
(function () {
  "use strict";
  var doc = document, root = doc.documentElement, L = window.LIBRARY;
  var fig = doc.getElementById("libNet");
  var canvas = doc.getElementById("netCanvas");
  if (!L || !L.papers || !L.papers.length || !fig || !canvas || !canvas.getContext) return;
  var ctx = canvas.getContext("2d");
  var stage = doc.getElementById("netStage"), tip = doc.getElementById("netTip");
  var side = doc.getElementById("netSide"), pickLine = doc.getElementById("netPick");
  var openBtn = doc.getElementById("netOpen");
  var nice = function (n) { return Number(n).toLocaleString("en-GB"); };
  var plural = function (n, one, many) { return nice(n) + " " + (n === 1 ? one : many); };
  var esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- the network ------------------------------------------------------- */
  var FIELDS = ["Accounting", "Finance", "Management"];
  var fieldOf = {}, jname = {};
  (L.journals || []).forEach(function (j) { fieldOf[j.code] = j.field; jname[j.code] = j.name; });
  var nodes = [], byName = {}, links = [], linkOf = {};
  L.papers.forEach(function (p, i) {
    var names = p.a.filter(function (a, k) { return a && p.a.indexOf(a) === k; });
    var fi = FIELDS.indexOf(fieldOf[p.j]);
    names.forEach(function (a) {
      var n = byName[a];
      if (!n) { n = byName[a] = { id: nodes.length, name: a, papers: [], fn: [0, 0, 0], fc: [0, 0, 0], nb: [] }; nodes.push(n); }
      n.papers.push(i);
      if (fi >= 0) { n.fn[fi]++; n.fc[fi] += p.c || 0; }
    });
    for (var x = 0; x < names.length; x++) for (var y = x + 1; y < names.length; y++) {
      var s = byName[names[x]], t = byName[names[y]];
      var key = Math.min(s.id, t.id) + "-" + Math.max(s.id, t.id), l = linkOf[key];
      if (!l) { l = linkOf[key] = { s: s, t: t, papers: [] }; links.push(l); s.nb.push(t); t.nb.push(s); }
      l.papers.push(i);
    }
  });
  nodes.forEach(function (n) {
    var f = 0;
    for (var k = 1; k < 3; k++) if (n.fn[k] > n.fn[f] || (n.fn[k] === n.fn[f] && n.fc[k] > n.fc[f])) f = k;
    var own = (L.fields || {})[n.name];
    n.field = own && FIELDS.indexOf(own) >= 0 ? FIELDS.indexOf(own) : f;
    n.deg = n.nb.length;
    n.np = n.papers.length;
  });

  // bridging: betweenness centrality (Brandes' algorithm, links unweighted)
  (function () {
    var N = nodes.length, cb = new Float64Array(N);
    for (var s = 0; s < N; s++) {
      var stack = [], pred = [], sigma = new Float64Array(N), dist = new Int32Array(N).fill(-1), delta = new Float64Array(N);
      for (var i = 0; i < N; i++) pred.push([]);
      sigma[s] = 1; dist[s] = 0;
      var queue = [s], qi = 0;
      while (qi < queue.length) {
        var v = queue[qi++]; stack.push(v);
        nodes[v].nb.forEach(function (wn) {
          var w = wn.id;
          if (dist[w] < 0) { dist[w] = dist[v] + 1; queue.push(w); }
          if (dist[w] === dist[v] + 1) { sigma[w] += sigma[v]; pred[w].push(v); }
        });
      }
      while (stack.length) {
        var w = stack.pop();
        for (var j = 0; j < pred[w].length; j++) { var u = pred[w][j]; delta[u] += sigma[u] / sigma[w] * (1 + delta[w]); }
        if (w !== s) cb[w] += delta[w];
      }
    }
    var top = 0;
    for (var k = 0; k < N; k++) { cb[k] /= 2; if (cb[k] > top) top = cb[k]; }
    nodes.forEach(function (n) { n.btw = top ? cb[n.id] / top * 100 : 0; });
  })();

  // connected groups, largest first: the largest starts at the centre of the layout
  (function () {
    var seen = {}, groups = [];
    nodes.forEach(function (n) {
      if (seen[n.id]) return;
      var g = [n], q = 0; seen[n.id] = 1;
      while (q < g.length) g[q++].nb.forEach(function (m) { if (!seen[m.id]) { seen[m.id] = 1; g.push(m); } });
      groups.push(g);
    });
    groups.sort(function (a, b) { return b.length - a.length; });
    var order = 0;
    groups.forEach(function (g, gi) { g.forEach(function (n) { n.group = gi; n.order = order++; }); });
    nodes.groups = groups;
  })();

  var MEASURES = {
    deg: { label: "Co-authors", key: "deg", rank: "Most co-authors", size: "co-authors", unit: function (v) { return plural(v, "co-author", "co-authors"); } },
    np: { label: "Papers", key: "np", rank: "Most papers", size: "papers", unit: function (v) { return plural(v, "paper", "papers"); } },
    btw: { label: "Bridging", key: "btw", rank: "Top bridges", size: "bridging", unit: function (v) { return "bridging " + Math.round(v); } }
  };
  var measure = MEASURES.deg;
  var ranked = function () {
    var k = measure.key;
    return nodes.slice().sort(function (a, b) { return b[k] - a[k] || b.np - a.np || b.deg - a.deg || a.name.localeCompare(b.name); });
  };

  /* ---- the simulation ------------------------------------------------------ */
  var alpha = 1, alphaTarget = 0, ALPHA_MIN = 0.002, ALPHA_DECAY = 1 - Math.pow(ALPHA_MIN, 1 / 320), VDECAY = 0.42;
  var aspect = 1.3;          // width / height of the drawing, kept in step with the canvas
  function sizeNodes() {
    var k = measure.key, top = 0;
    nodes.forEach(function (n) { if (n[k] > top) top = n[k]; });
    nodes.forEach(function (n) { n.r = 3.2 + 12.5 * Math.sqrt(top ? n[k] / top : 0); });
  }
  sizeNodes();
  nodes.forEach(function (n) {
    var i = n.order, rad = 9 * Math.sqrt(0.5 + i), ang = i * Math.PI * (3 - Math.sqrt(5));
    n.x = rad * Math.cos(ang) * 1.2; n.y = rad * Math.sin(ang); n.vx = 0; n.vy = 0; n.fx = null; n.fy = null;
  });
  links.forEach(function (l) {
    l.w = l.papers.length;
    l.strength = 1 / Math.min(l.s.deg, l.t.deg);
    l.bias = l.s.deg / (l.s.deg + l.t.deg);
  });

  function tick() {
    alpha += (alphaTarget - alpha) * ALPHA_DECAY;
    var i, j, a, b, dx, dy, d2, d, w, N = nodes.length;
    // links pull co-authors to a set distance
    for (i = 0; i < links.length; i++) {
      var l = links[i]; a = l.s; b = l.t;
      dx = b.x + b.vx - a.x - a.vx; dy = b.y + b.vy - a.y - a.vy;
      d = Math.sqrt(dx * dx + dy * dy) || 1e-6;
      w = (d - (15 + a.r + b.r)) / d * alpha * l.strength * 0.9;
      dx *= w; dy *= w;
      b.vx -= dx * l.bias; b.vy -= dy * l.bias;
      a.vx += dx * (1 - l.bias); a.vy += dy * (1 - l.bias);
    }
    // every pair pushes apart (charge), and overlapping nodes are moved off each other
    for (i = 0; i < N; i++) {
      a = nodes[i];
      for (j = i + 1; j < N; j++) {
        b = nodes[j];
        dx = b.x - a.x; dy = b.y - a.y; d2 = dx * dx + dy * dy;
        if (d2 > 90000) continue;
        if (d2 < 1) { dx = (Math.random() - .5) || .1; dy = (Math.random() - .5) || .1; d2 = dx * dx + dy * dy; }
        var push = -26 * alpha / Math.max(d2, 4);
        a.vx += dx * push; a.vy += dy * push; b.vx -= dx * push; b.vy -= dy * push;
        var rr = a.r + b.r + 2.5;
        if (d2 < rr * rr) {
          d = Math.sqrt(d2);
          var o = (rr - d) / d * 0.5 * 0.7;
          a.vx -= dx * o; a.vy -= dy * o; b.vx += dx * o; b.vy += dy * o;
        }
      }
    }
    // a weak pull to the centre, stronger up and down so the layout takes the shape of the panel
    var gx = 0.06 / aspect, gy = 0.06 * aspect;
    for (i = 0; i < N; i++) {
      a = nodes[i];
      a.vx -= a.x * gx * alpha; a.vy -= a.y * gy * alpha;
      if (a.fx != null) { a.x = a.fx; a.y = a.fy; a.vx = a.vy = 0; continue; }
      a.vx *= 1 - VDECAY; a.vy *= 1 - VDECAY;
      a.x += a.vx; a.y += a.vy;
    }
  }

  /* ---- drawing ------------------------------------------------------------- */
  var W = 0, H = 0, dpr = 1, view = { k: 1, x: 0, y: 0 }, autoFit = true, full = false;
  var C = {};
  function readColours() {
    var cs = getComputedStyle(fig);
    var get = function (v, d) { return (cs.getPropertyValue(v) || "").trim() || d; };
    C.f = [get("--net-acc", "#338ced"), get("--net-fin", "#e76624"), get("--net-mgt", "#00a888")];
    C.surface = get("--net-surface", "#0f1218");
    C.text = get("--text", "#ece7dc");
    C.rgb = get("--rgb-text", "236, 231, 220");
    C.sans = get("--sans", "sans-serif");
  }
  readColours();

  function fitTarget() {
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    nodes.forEach(function (n) {
      if (n.x - n.r < x0) x0 = n.x - n.r; if (n.x + n.r > x1) x1 = n.x + n.r;
      if (n.y - n.r < y0) y0 = n.y - n.r; if (n.y + n.r > y1) y1 = n.y + n.r;
    });
    var pad = full ? 30 : 14, k = Math.min((W - 2 * pad) / Math.max(x1 - x0, 1), (H - 2 * pad) / Math.max(y1 - y0, 1), full ? 2.2 : 1.4);
    return { k: k, x: W / 2 - (x0 + x1) / 2 * k, y: H / 2 - (y0 + y1) / 2 * k };
  }
  function fit(now) {
    var t = fitTarget(), e = now ? 1 : 0.14;
    view.k += (t.k - view.k) * e; view.x += (t.x - view.x) * e; view.y += (t.y - view.y) * e;
  }
  var sx = function (n) { return n.x * view.k + view.x; };
  var sy = function (n) { return n.y * view.k + view.y; };

  // what is lit: the filters on the list (library.js), the picked author and the one under the pointer
  var live = null;           // ids of the papers that match the list's search and filters; null = all
  var picked = null, hover = null;
  var isLive = function (n) {
    if (!live) return true;
    for (var i = 0; i < n.papers.length; i++) if (live[n.papers[i]]) return true;
    return false;
  };
  var linkLive = function (l) {
    if (!live) return true;
    for (var i = 0; i < l.papers.length; i++) if (live[l.papers[i]]) return true;
    return false;
  };

  function labelSet() {
    var out = [], seen = {};
    var add = function (n) { if (n && !seen[n.id]) { seen[n.id] = 1; out.push(n); } };
    add(picked);              // the author under the pointer is named by the tooltip
    var focus = hover || picked;
    if (focus && full) focus.nb.slice().sort(function (a, b) { return b[measure.key] - a[measure.key]; }).forEach(add);
    ranked().filter(isLive).slice(0, full ? 16 : 5).forEach(add);
    return out;
  }

  function draw() {
    if (!W || !H) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    var focus = hover || picked, near = {};
    if (focus) { near[focus.id] = 1; focus.nb.forEach(function (m) { near[m.id] = 1; }); }
    var k = view.k, lw = Math.max(0.6, Math.min(1, k));

    // links
    ctx.lineCap = "round";
    links.forEach(function (l) {
      var on = focus ? (l.s === focus || l.t === focus) : linkLive(l);
      var a = on ? (focus ? 0.72 : 0.26) : (focus ? 0.05 : 0.07);
      ctx.strokeStyle = "rgba(" + C.rgb + "," + a + ")";
      ctx.lineWidth = lw * (1 + Math.min(l.w - 1, 3) * 0.9) * (on && focus ? 1.4 : 1);
      ctx.beginPath(); ctx.moveTo(sx(l.s), sy(l.s)); ctx.lineTo(sx(l.t), sy(l.t)); ctx.stroke();
    });

    // nodes: small ones first, the lit ones last
    var list = nodes.slice().sort(function (a, b) {
      var la = focus ? (near[a.id] ? 1 : 0) : (isLive(a) ? 1 : 0), lb = focus ? (near[b.id] ? 1 : 0) : (isLive(b) ? 1 : 0);
      return la - lb || a.r - b.r;
    });
    list.forEach(function (n) {
      var on = focus ? !!near[n.id] : isLive(n), r = Math.max(n.r * k, 1.6);
      ctx.globalAlpha = on ? 1 : 0.2;
      ctx.beginPath(); ctx.arc(sx(n), sy(n), r, 0, 6.2832);
      ctx.fillStyle = C.f[n.field]; ctx.fill();
      ctx.lineWidth = 1.5; ctx.strokeStyle = C.surface; ctx.stroke();
      if (n === picked || n === hover) {
        ctx.beginPath(); ctx.arc(sx(n), sy(n), r + 2.6, 0, 6.2832);
        ctx.lineWidth = 2; ctx.strokeStyle = C.text; ctx.stroke();
      }
    });
    ctx.globalAlpha = 1;

    // names, most important first, each placed where it does not cover another name
    var fs = full ? 12.5 : 11.5, boxes = [];
    ctx.font = "600 " + fs + "px " + C.sans;
    ctx.textBaseline = "middle";
    labelSet().forEach(function (n) {
      var must = n === picked, on = focus ? !!near[n.id] : isLive(n);
      if (!on && !must) return;
      var x = sx(n), y = sy(n), r = Math.max(n.r * k, 1.6) + 4, tw = ctx.measureText(n.name).width, h = fs + 4;
      var spots = [[x + r, y - h / 2], [x - r - tw, y - h / 2], [x - tw / 2, y - r - h], [x - tw / 2, y + r]], at = null;
      for (var s = 0; s < spots.length && !at; s++) {
        var bx = spots[s][0], by = spots[s][1], bad = bx < 2 || by < 2 || bx + tw > W - 2 || by + h > H - 2;
        for (var b = 0; !bad && b < boxes.length; b++) {
          var o = boxes[b];
          if (bx < o[0] + o[2] + 3 && bx + tw + 3 > o[0] && by < o[1] + o[3] && by + h > o[1]) bad = true;
        }
        if (!bad) at = spots[s];
      }
      if (!at) {
        if (!must) return;          // the picked author's name is always shown, inside the canvas
        at = [x + r + tw > W - 2 ? Math.max(2, x - r - tw) : x + r, Math.min(Math.max(y - h / 2, 2), H - h - 2)];
      }
      boxes.push([at[0], at[1], tw, h]);
      ctx.lineWidth = 3.5; ctx.lineJoin = "round"; ctx.strokeStyle = C.surface; ctx.strokeText(n.name, at[0], at[1] + h / 2);
      ctx.fillStyle = C.text; ctx.fillText(n.name, at[0], at[1] + h / 2);
    });
  }

  /* ---- the loop: runs while the layout moves, rests otherwise -------------- */
  var raf = 0, seen = false;
  function frame() {
    raf = 0;
    if (alpha > ALPHA_MIN || alphaTarget > 0) tick();
    if (autoFit) fit(false);
    draw();
    if (alpha > ALPHA_MIN || alphaTarget > 0 || (autoFit && Math.abs(fitTarget().k - view.k) > 0.002)) wake();
  }
  function wake() { if (!raf && (seen || full)) raf = requestAnimationFrame(frame); }
  function reheat(a) { alpha = Math.max(alpha, a); if (still) settle(); else wake(); }
  function settle() {
    var guard = 0;
    while ((alpha > ALPHA_MIN || alphaTarget > 0) && guard++ < 600) { tick(); if (alphaTarget > 0 && guard > 40) break; }
    if (autoFit) fit(true);
    draw();
  }

  function resize() {
    var r = stage.getBoundingClientRect();
    var w = Math.round(r.width), h = Math.round(r.height);
    if (!w || !h) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = w; H = h; aspect = Math.max(0.6, Math.min(2.4, W / H));
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    canvas.style.width = W + "px"; canvas.style.height = H + "px";
    if (autoFit) fit(true);
    draw();
    if (alpha > ALPHA_MIN) wake();
  }
  if (window.ResizeObserver) new ResizeObserver(resize).observe(stage);
  else window.addEventListener("resize", resize);

  // start when the panel comes into view; in reduced motion, lay it out at once
  function start() {
    if (seen) return;
    seen = true;
    resize();
    if (still) settle(); else wake();
  }
  if (window.IntersectionObserver) {
    new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) start(); }); }).observe(fig);
  } else start();

  new MutationObserver(function () { readColours(); if (full) drawSide(); draw(); }).observe(root, { attributes: true, attributeFilter: ["data-theme"] });

  /* ---- pointer: hover, pick, drag; in full screen also pan and zoom ---------- */
  function nodeAt(px, py) {
    var best = null, bd = Infinity;
    nodes.forEach(function (n) {
      var dx = sx(n) - px, dy = sy(n) - py, d = dx * dx + dy * dy, r = Math.max(n.r * view.k, 1.6) + (full ? 5 : 4);
      if (d < r * r && d < bd) { bd = d; best = n; }
    });
    return best;
  }
  var pos = function (ev) { var r = canvas.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };

  function showTip(n) {
    if (!n) { tip.hidden = true; return; }
    tip.innerHTML = "<b>" + esc(n.name) + "</b><span>" + esc(plural(n.np, "paper", "papers") + " · " + plural(n.deg, "co-author", "co-authors")) +
      (measure.key === "btw" ? " · bridging " + Math.round(n.btw) : "") + "</span><span>" + esc(FIELDS[n.field]) + "</span>";
    tip.hidden = false;
    var x = sx(n), y = sy(n) - Math.max(n.r * view.k, 1.6) - 8, half = tip.offsetWidth / 2 + 4;
    tip.style.left = Math.min(Math.max(x, half), W - half) + "px";
    tip.style.top = Math.max(y, tip.offsetHeight + 4) + "px";
  }
  function setHover(n) {
    if (n === hover) return;
    hover = n;
    canvas.style.cursor = n ? "pointer" : (full ? "grab" : "default");
    showTip(n);
    if (!raf) draw();
  }

  var drag = null;          // { node } or { pan: true }, with where it started
  canvas.addEventListener("pointerdown", function (ev) {
    if (ev.button !== 0) return;
    var p = pos(ev), n = nodeAt(p[0], p[1]);
    // in the panel a finger scrolls the page; nodes are dragged with a mouse or pen, or in full screen
    if (ev.pointerType === "touch" && !full) { drag = { tap: true, node: n, x0: p[0], y0: p[1] }; return; }
    drag = { node: n, pan: !n && full, x0: p[0], y0: p[1], vx: view.x, vy: view.y, moved: false };
    try { canvas.setPointerCapture(ev.pointerId); } catch (e) { /* fine */ }
    if (drag.pan) canvas.style.cursor = "grabbing";
  });
  canvas.addEventListener("pointermove", function (ev) {
    var p = pos(ev);
    if (drag && !drag.tap) {
      if (Math.abs(p[0] - drag.x0) + Math.abs(p[1] - drag.y0) > 4) drag.moved = true;
      if (drag.node && drag.moved) {
        var n = drag.node;
        n.fx = (p[0] - view.x) / view.k; n.fy = (p[1] - view.y) / view.k;
        alphaTarget = 0.25; reheat(0.25);
        tip.hidden = true;
      } else if (drag.pan && drag.moved) {
        autoFit = false; view.x = drag.vx + p[0] - drag.x0; view.y = drag.vy + p[1] - drag.y0;
        if (!raf) draw();
      }
      return;
    }
    if (ev.pointerType !== "touch") setHover(nodeAt(p[0], p[1]));
  });
  function endDrag(ev) {
    if (!drag) return;
    var d = drag; drag = null;
    if (d.node && d.node.fx != null) { d.node.fx = d.node.fy = null; alphaTarget = 0; }
    canvas.style.cursor = hover ? "pointer" : (full ? "grab" : "default");
    if (ev.type === "pointercancel") return;
    var p = pos(ev);
    if (d.tap && Math.abs(p[0] - d.x0) + Math.abs(p[1] - d.y0) > 8) return;
    if (!d.moved || d.tap) {
      var n = d.tap ? nodeAt(p[0], p[1]) : d.node;
      if (n) pick(picked === n ? null : n);
      else if (picked) pick(null);
    }
  }
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);
  canvas.addEventListener("pointerleave", function () { if (!drag) setHover(null); });
  canvas.addEventListener("wheel", function (ev) {
    if (!full) return;                    // in the panel the wheel scrolls the page
    ev.preventDefault();
    var p = pos(ev); zoomAt(p[0], p[1], Math.exp(-ev.deltaY * 0.0015));
  }, { passive: false });
  function zoomAt(px, py, f) {
    var k = Math.max(0.15, Math.min(8, view.k * f));
    f = k / view.k;
    autoFit = false;
    view.x = px - (px - view.x) * f; view.y = py - (py - view.y) * f; view.k = k;
    hover = null; tip.hidden = true;
    if (!raf) draw();
  }

  /* ---- picking an author: the list below shows their papers ---------------- */
  function pick(n) {
    doc.dispatchEvent(new CustomEvent("library:author", { detail: { name: n ? n.name : "" } }));
  }
  function setPicked(n) {
    picked = n || null;
    if (picked && full) {
      // bring the picked author into view if they are off screen
      var x = sx(picked), y = sy(picked);
      if (x < 40 || y < 40 || x > W - 40 || y > H - 40) { autoFit = false; view.x += W / 2 - x; view.y += H / 2 - y; }
    }
    writePick();
    if (full) drawSide();
    if (!raf) draw();
  }
  function writePick() {
    if (!pickLine) return;
    if (!picked) {
      pickLine.innerHTML = "Size shows " + esc(measure.size) + ". " + (matchMedia("(hover: hover)").matches ? "Select an author to list their papers." : "Tap an author to list their papers.");
      return;
    }
    pickLine.innerHTML = "<b>" + esc(picked.name) + "</b> " + esc(plural(picked.np, "paper", "papers") + " · " + plural(picked.deg, "co-author", "co-authors")) +
      ' <a href="#libCount" class="libnet__go" data-net-go>See the papers ↓</a> <button type="button" class="libnet__clear" data-net-clear>Clear</button>';
  }
  if (pickLine) pickLine.addEventListener("click", function (ev) {
    var t = ev.target;
    if (t.closest("[data-net-clear]")) pick(null);
    else if (t.closest("[data-net-go]")) {
      ev.preventDefault();
      if (full) close();
      var bar = doc.getElementById("libCount");
      if (bar) bar.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" });
    }
  });

  // the list changed (library.js): dim the authors whose papers are filtered out
  function onDrawn(info) {
    if (!info) return;
    live = null;
    if (info.kind === "pub" && info.match && info.match.length < L.papers.length) {
      live = {};
      info.match.forEach(function (i) { live[i] = 1; });
    }
    var n = info.kind === "pub" && info.author ? byName[info.author] || null : null;
    if (n !== picked) setPicked(n);
    else { if (full) drawSide(); if (!raf) draw(); }
  }
  doc.addEventListener("library:drawn", function (ev) { onDrawn(ev.detail); });
  onDrawn(window.LIB_NOW);

  /* ---- full screen: zoom, the measure, the ranking, the picked author -------- */
  var lastFocus = null;
  function open() {
    if (full) return;
    full = true; lastFocus = doc.activeElement;
    fig.classList.add("is-full");
    fig.setAttribute("role", "dialog"); fig.setAttribute("aria-modal", "true");
    root.classList.add("net-open");
    openBtn.setAttribute("aria-expanded", "true");
    openBtn.setAttribute("aria-label", "Close the full-screen network");
    readColours(); autoFit = true; drawSide(); writePick();
    canvas.style.cursor = "grab";
    resize(); reheat(0.12);
    openBtn.focus({ preventScroll: true });
  }
  function close() {
    if (!full) return;
    full = false;
    fig.classList.remove("is-full");
    fig.removeAttribute("role"); fig.removeAttribute("aria-modal");
    root.classList.remove("net-open");
    openBtn.setAttribute("aria-expanded", "false");
    openBtn.setAttribute("aria-label", "Open the network full screen");
    readColours(); autoFit = true; hover = null; tip.hidden = true; canvas.style.cursor = "default";
    resize(); reheat(0.08);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  openBtn.addEventListener("click", function () { if (full) close(); else open(); });
  doc.addEventListener("keydown", function (ev) {
    if (!full) return;
    if (ev.key === "Escape") { ev.preventDefault(); close(); return; }
    if (ev.key === "Tab") {         // keep the focus inside the full-screen view
      var f = Array.prototype.filter.call(fig.querySelectorAll("button, a[href], summary, select, [tabindex]"), function (el) { return el.offsetParent !== null && !el.disabled; });
      if (!f.length) return;
      if (ev.shiftKey && doc.activeElement === f[0]) { ev.preventDefault(); f[f.length - 1].focus(); }
      else if (!ev.shiftKey && doc.activeElement === f[f.length - 1]) { ev.preventDefault(); f[0].focus(); }
    }
  });
  Array.prototype.forEach.call(fig.querySelectorAll("[data-zoom]"), function (b) {
    b.addEventListener("click", function () {
      var z = b.getAttribute("data-zoom");
      if (z === "fit") { autoFit = true; fit(false); wake(); if (!raf) draw(); }
      else zoomAt(W / 2, H / 2, z === "in" ? 1.35 : 1 / 1.35);
    });
  });

  function drawSide() {
    if (!side) return;
    var rows = ranked(), top = rows.slice(0, 15), key = measure.key;
    var val = function (n) { return key === "btw" ? String(Math.round(n.btw)) : nice(n[key]); };
    var html = '<div class="libnet__group"><span class="libnet__label" id="netSizeL">Size by</span>' +
      '<div class="seg seg--sm" role="group" aria-labelledby="netSizeL">' +
      ["deg", "np", "btw"].map(function (k) { return '<button type="button" data-measure="' + k + '" aria-pressed="' + (k === key) + '">' + MEASURES[k].label + "</button>"; }).join("") +
      "</div></div>";
    if (picked) {
      var ps = picked.papers.map(function (i) { return L.papers[i]; }).sort(function (a, b) { return (b.d || "").localeCompare(a.d || ""); });
      html += '<section class="libnet__card" aria-label="' + esc(picked.name) + '"><h3>' + esc(picked.name) + "</h3>" +
        '<p class="libnet__nums">' + esc(FIELDS[picked.field]) + " · " + esc(plural(picked.np, "paper", "papers")) + " · " + esc(plural(picked.deg, "co-author", "co-authors")) +
        " · bridging " + Math.round(picked.btw) + "</p><ol class=\"libnet__papers\">" +
        ps.map(function (p) {
          return '<li><a href="https://doi.org/' + esc(p.doi) + '" target="_blank" rel="noopener">' + esc(p.t) + "</a><span>" + esc(p.j) + " " + esc(p.y) + "</span></li>";
        }).join("") + "</ol>" +
        (picked.nb.length ? '<p class="libnet__label">Co-authors</p><p class="libnet__chips">' + picked.nb.slice().sort(function (a, b) { return a.name.localeCompare(b.name); })
          .map(function (m) { return '<button type="button" data-author="' + esc(m.name) + '">' + esc(m.name) + "</button>"; }).join("") + "</p>" : "") +
        '<p class="libnet__acts2"><a href="#libCount" data-net-go class="btn btn--sm btn--line">Show in the library</a> <button type="button" data-net-clear class="libnet__clear">Clear</button></p></section>';
    }
    html += '<section><h3 class="libnet__h">' + esc(measure.rank) + '</h3><ol class="libnet__rank">' +
      top.map(function (n, i) {
        return '<li><button type="button" data-author="' + esc(n.name) + '" aria-pressed="' + (n === picked) + '"><span class="libnet__pos">' + (i + 1) + "</span>" +
          '<i style="background:' + C.f[n.field] + '" aria-hidden="true"></i><span class="libnet__nm">' + esc(n.name) + '</span><span class="libnet__v">' + val(n) + "</span></button></li>";
      }).join("") + "</ol></section>";
    html += '<details class="libchart__more"><summary>Show the numbers</summary><table><thead><tr><th>Author</th><th>Field</th><th>Papers</th><th>Co-authors</th><th>Bridging</th></tr></thead><tbody>' +
      rows.slice(0, 40).map(function (n) {
        return "<tr><td>" + esc(n.name) + "</td><td>" + esc(FIELDS[n.field]) + "</td><td>" + n.np + "</td><td>" + n.deg + "</td><td>" + Math.round(n.btw) + "</td></tr>";
      }).join("") + "</tbody></table></details>";
    html += '<p class="libnet__note">Two authors are linked when they wrote a paper together in the library’s ' + nice(L.papers.length) + " published papers; a thicker line means more papers together. " +
      "Colour shows the field of most of an author’s papers, or the field an author has stated. Bridging is betweenness centrality: how often an author lies on the shortest path between two other authors, scaled so that the top author scores 100. " +
      "Names are matched as they appear in the journals’ records, so the same person under two spellings counts twice.</p>";
    side.innerHTML = html;
  }
  if (side) side.addEventListener("click", function (ev) {
    var t = ev.target, b;
    if ((b = t.closest("[data-measure]"))) { setMeasure(b.getAttribute("data-measure")); return; }
    if ((b = t.closest("[data-author]"))) { var n = byName[b.getAttribute("data-author")]; if (n) pick(picked === n ? null : n); return; }
    if (t.closest("[data-net-clear]")) { pick(null); return; }
    if (t.closest("[data-net-go]")) {
      ev.preventDefault(); close();
      var bar = doc.getElementById("libCount");
      if (bar) bar.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" });
    }
  });
  function setMeasure(k) {
    if (!MEASURES[k] || measure === MEASURES[k]) return;
    measure = MEASURES[k];
    sizeNodes();
    drawSide(); writePick();
    reheat(0.35);
  }

  /* ---- words -------------------------------------------------------------- */
  function subLine() {
    return nice(nodes.length) + " authors · " + nice(links.length) + " co-author links";
  }
  var s0 = doc.getElementById("netSub"); if (s0) s0.textContent = subLine();
  var top3 = ranked().slice(0, 3).map(function (n) { return n.name; });
  canvas.setAttribute("aria-label", "Co-author network of the " + nice(nodes.length) + " authors of the " + nice(L.papers.length) +
    " published papers, with " + nice(links.length) + " links between co-authors. The authors with the most co-authors are " + top3.join(", ") +
    ". Open the network full screen for a ranked list and a table.");
  writePick();
})();
