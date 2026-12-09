/* ==========================================================================
   "Singapore, right now": a live map of the island. No dependencies.

   Everything on it comes from Singapore's open data (data.gov.sg), read by the
   visitor's browser while the panel is on screen:
     - available taxis (LTA), drawn as dots;
     - the two-hour weather forecast for each area (NEA), drawn as icons;
     - rainfall and air temperature (NEA).
   Coming events are NOT live: they are a short list kept by hand in js/data.js
   (SITE.sgEvents), shown in the fourth box, as pins on the map and as a list.
   The island behind them is drawn from assets/sg-areas.json, the planning-area
   boundaries of URA's Master Plan 2019 (also from data.gov.sg), simplified. If
   that file cannot be read, the taxis still trace the island on their own.

   The feeds need no key but allow only a few requests every ten seconds, so
   they are read one at a time. If a feed does not answer, its figure keeps
   the last value and the footer line says so.
   ========================================================================== */
(function () {
  "use strict";

  var V2 = "https://api-open.data.gov.sg/v2/real-time/api/";
  var V1 = "https://api.data.gov.sg/v1/";

  // data-base on <html> is the path back to the site's top folder ("../" on the CV page)
  var LAND_URL = (document.documentElement.getAttribute("data-base") || "") + "assets/sg-areas.json";

  // the window of the map, in degrees
  var LON0 = 103.59, LON1 = 104.10, LAT0 = 1.155, LAT1 = 1.485;
  var KM10 = 10 / 111.32; // ten kilometres, in degrees

  // the forecast areas [name, latitude, longitude], as the forecast feed lists them
  var AREAS = [
    ["Ang Mo Kio",1.3750,103.8390], ["Bedok",1.3210,103.9240], ["Bishan",1.3508,103.8390],
    ["Boon Lay",1.3040,103.7010], ["Bukit Batok",1.3530,103.7540], ["Bukit Merah",1.2770,103.8190],
    ["Bukit Panjang",1.3620,103.7720], ["Bukit Timah",1.3250,103.7910], ["Central Water Catchment",1.3800,103.8050],
    ["Changi",1.3570,103.9870], ["Choa Chu Kang",1.3770,103.7450], ["City",1.2920,103.8440],
    ["Clementi",1.3150,103.7600], ["Geylang",1.3180,103.8840], ["Hougang",1.3612,103.8860],
    ["Jalan Bahar",1.3470,103.6700], ["Jurong East",1.3260,103.7370], ["Jurong Island",1.2660,103.6990],
    ["Jurong West",1.3404,103.7050], ["Kallang",1.3120,103.8620], ["Lim Chu Kang",1.4230,103.7173],
    ["Mandai",1.4190,103.8120], ["Marine Parade",1.2970,103.8910], ["Novena",1.3270,103.8260],
    ["Pasir Ris",1.3700,103.9480], ["Paya Lebar",1.3580,103.9140], ["Pioneer",1.3150,103.6750],
    ["Pulau Tekong",1.4030,104.0530], ["Pulau Ubin",1.4040,103.9600], ["Punggol",1.4010,103.9040],
    ["Queenstown",1.2910,103.7858], ["Seletar",1.4040,103.8690], ["Sembawang",1.4450,103.8185],
    ["Sengkang",1.3840,103.8914], ["Sentosa",1.2430,103.8320], ["Serangoon",1.3570,103.8650],
    ["Southern Islands",1.2080,103.8420], ["Sungei Kadut",1.4130,103.7560], ["Tampines",1.3450,103.9440],
    ["Tanglin",1.3080,103.8130], ["Tengah",1.3740,103.7150], ["Toa Payoh",1.3343,103.8563], ["Tuas",1.2949,103.6350],
    ["Western Islands",1.2059,103.7460], ["Western Water Catchment",1.4050,103.6890], ["Woodlands",1.4320,103.7865],
    ["Yishun",1.4180,103.8390],
  ];
  var NUS = { name: "NUS", lat: 1.2966, lon: 103.7764 };

  // icon outlines on a 24 x 24 grid (adapted from the Feather icon set, MIT licence)
  var ICON = {
    cloud: ["M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"],
    rain: ["M20 16.58A5 5 0 0 0 18 7h-1.26A8 8 0 1 0 4 15.25", "M8 14v6M12 16v6M16 14v6"],
    thunder: ["M19 16.9A5 5 0 0 0 18 7h-1.26a8 8 0 1 0-11.62 9", "M13 11l-4 6h6l-4 6"],
    fair: ["M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0z", "M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"],
    night: ["M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"],
    wind: ["M9.59 4.59A2 2 0 1 1 11 8H2m10.59 11.41A2 2 0 1 0 14 16H2m15.73-8.27A2.5 2.5 0 1 1 19.5 12H2"],
    haze: ["M4 8h16M2 12h20M5 16h14"],
  };
  // lower = more worth showing when two icons would overlap
  var RANK = { thunder: 0, rain: 1, haze: 2, wind: 3, cloud: 4, partly: 5, partlyNight: 5, fair: 6, night: 6 };

  function kindOf(text) {
    var t = String(text || "").toLowerCase();
    if (!t) return null;
    if (t.indexOf("thunder") > -1) return "thunder";
    if (/rain|shower|drizzle/.test(t)) return "rain";
    if (/haz|mist|fog|smok/.test(t)) return "haze";
    if (t.indexOf("wind") > -1) return "wind";
    if (t.indexOf("partly") > -1) return t.indexOf("night") > -1 ? "partlyNight" : "partly";
    if (t.indexOf("cloud") > -1 || t.indexOf("overcast") > -1) return "cloud";
    if (t.indexOf("night") > -1) return "night";
    return "fair";
  }

  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var sentence = function (s) { s = String(s || "").toLowerCase(); return s.charAt(0).toUpperCase() + s.slice(1); };
  var plain = function (s) { return String(s || "").replace(/\s*\((day|night)\)\s*/i, "").trim(); };

  var clockFmt = null, hourFmt = null;
  try {
    clockFmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Singapore" });
    hourFmt = new Intl.DateTimeFormat("en-SG", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Singapore" });
  } catch (e) { /* the times are simply left out */ }
  function clock(d) { var t = d ? new Date(d) : new Date(); return clockFmt && !isNaN(t) ? clockFmt.format(t) : ""; }
  function hour(d) { var t = new Date(d); return hourFmt && !isNaN(t) ? hourFmt.format(t).toLowerCase() : ""; }

  /* ---- reading the feeds (each is accepted in its older and newer layout) ---- */
  function unwrap(j) {
    if (!j) throw new Error("empty");
    if (typeof j.code === "number" && j.code !== 0) throw new Error("code " + j.code);
    return j.data && typeof j.data === "object" && !Array.isArray(j.data) ? j.data : j;
  }

  function parseTaxi(j) {
    var f = j && j.features && j.features[0];
    var co = f && f.geometry && f.geometry.coordinates;
    if (!co || !co.length) throw new Error("no taxis");
    var a = new Float32Array(co.length * 2);
    for (var i = 0; i < co.length; i++) { a[2 * i] = co[i][0]; a[2 * i + 1] = co[i][1]; }
    return { pts: a, n: co.length, time: f.properties && f.properties.timestamp };
  }

  function parseForecast(j) {
    var d = unwrap(j), it = d.items && d.items[0];
    if (!it || !it.forecasts || !it.forecasts.length) throw new Error("no forecast");
    var map = {};
    it.forecasts.forEach(function (f) { map[f.area] = f.forecast; });
    var vp = it.valid_period || {};
    return { map: map, start: vp.start, end: vp.end };
  }

  function parseStations(j) {
    var d = unwrap(j), st, rd, time;
    if (d.metadata) {
      st = d.metadata.stations; rd = d.items && d.items[0] && d.items[0].readings; time = d.items && d.items[0] && d.items[0].timestamp;
    } else {
      var blk = d.readings && d.readings[0];
      st = d.stations; rd = blk && blk.data; time = blk && blk.timestamp;
    }
    if (!st || !rd) throw new Error("no readings");
    var by = {}, out = [];
    st.forEach(function (s) { by[s.id] = s; });
    rd.forEach(function (r) {
      var s = by[r.station_id || r.stationId], v = Number(r.value);
      if (s && s.location && isFinite(v)) out.push({ name: s.name, lat: Number(s.location.latitude), lon: Number(s.location.longitude), v: v });
    });
    if (!out.length) throw new Error("no readings");
    return { list: out, time: time };
  }

  /* ---- events: a hand-kept list in js/data.js, not a live feed ---- */
  var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var MONTH = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  function todaySg() {
    try { return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Singapore", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date()); }
    catch (e) { return new Date().toISOString().slice(0, 10); }
  }
  // "13 Dec", "16–18 Jan 2027", "30 Dec 2026 – 2 Jan 2027" (the year is given when it is not this year)
  function when(start, end, today) {
    var a = start.split("-").map(Number), b = (end || start).split("-").map(Number), yNow = +today.slice(0, 4);
    var yr = function (y) { return y !== yNow ? " " + y : ""; };
    if (start === (end || start)) return a[2] + " " + MON[a[1] - 1] + yr(a[0]);
    if (a[0] === b[0] && a[1] === b[1]) return a[2] + "–" + b[2] + " " + MON[a[1] - 1] + yr(a[0]);
    return a[2] + " " + MON[a[1] - 1] + yr(a[0]) + " – " + b[2] + " " + MON[b[1] - 1] + yr(b[0]);
  }

  function getJson(url) {
    var ctl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctl) ctl.abort(); }, 12000);
    var done = function () { clearTimeout(timer); };
    return fetch(url, { signal: ctl ? ctl.signal : undefined, cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (j) { done(); return j; }, function (e) { done(); throw e; });
  }

  /* ---------------------------------------------------------------------- */
  window.initSgMap = function (root) {
    if (!root || !window.fetch) return null;
    var canvas = root.querySelector("canvas");
    var tip = root.querySelector("[data-sg-tip]");
    if (!canvas || !canvas.getContext) return null;
    var ctx = canvas.getContext("2d");
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    var W = 0, H = 0, dpr = 1, sc = 1, ox = 0, oy = 0, iconSize = 14;
    var col = readColors();
    var glow = document.createElement("canvas"), gctx = glow.getContext("2d");
    var grid = document.createElement("canvas"), dctx = grid.getContext("2d");
    var landC = document.createElement("canvas"), lctx = landC.getContext("2d"), land = null;
    var paths = {}, canPath = typeof window.Path2D === "function";

    var data = { taxi: null, forecast: null, rain: null, temp: null };
    // coming events, from the hand-kept list; an event leaves the panel once its last day has passed
    var EV = (window.SITE && window.SITE.sgEvents) || null, today = todaySg(), pins = [];
    var events = EV ? EV.list.filter(function (e) { return (e.end || e.start) >= today; })
      .sort(function (a, b) { return a.start < b.start ? -1 : a.start > b.start ? 1 : 0; }) : [];
    var cur = null, prev = null, fadeAt = 0;      // taxi dots on screen, and the set they replace
    var nodes = [], home = null, tour = [], tourAt = 0, tourNode = null, hover = null, picked = null, pickedUntil = 0;
    var running = false, raf = 0, lastDraw = 0, onScreen = false, lastOk = 0;

    function readColors() {
      var cs = getComputedStyle(document.documentElement);
      var g = function (n) { return cs.getPropertyValue(n).trim(); };
      return { text: g("--rgb-text"), accent: g("--rgb-accent"), teal: g("--rgb-teal"), bg: g("--rgb-bg") };
    }
    function set(name, text) {
      var el = root.querySelector('[data-sg="' + name + '"]');
      if (el && el.textContent !== text) el.textContent = text;
    }
    var X = function (lon) { return ox + (lon - LON0) * sc; };
    var Y = function (lat) { return oy + (LAT1 - lat) * sc; };

    /* ---- layout ---------------------------------------------------------- */
    function project(pts) {
      if (!pts) return null;
      var n = pts.length / 2, xs = new Float32Array(n), ys = new Float32Array(n), k = 0;
      for (var i = 0; i < n; i++) {
        var lon = pts[2 * i], lat = pts[2 * i + 1];
        if (lon < LON0 || lon > LON1 || lat < LAT0 || lat > LAT1) continue;
        xs[k] = X(lon); ys[k] = Y(lat); k++;
      }
      return { x: xs, y: ys, n: k };
    }

    function resize() {
      var w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      W = w; H = h;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      sc = Math.min(W / (LON1 - LON0), H / (LAT1 - LAT0));
      ox = (W - sc * (LON1 - LON0)) / 2; oy = (H - sc * (LAT1 - LAT0)) / 2;
      iconSize = clamp(W / 44, 11, 17);
      cur = data.taxi ? project(data.taxi.pts) : null; prev = null;
      buildGrid(); buildLand(); buildGlow(); buildNodes();
      if (!running) draw(performance.now());
    }

    // the island: a coastline, a faint fill, and the planning-area borders inside it
    function buildLand() {
      landC.width = canvas.width; landC.height = canvas.height;
      lctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      lctx.clearRect(0, 0, W, H);
      if (!land) return;
      var trace = function (area) {
        lctx.beginPath();
        for (var r = 0; r < area.length; r++) {
          var ring = area[r];
          for (var i = 0; i < ring.length; i += 2) {
            if (i) lctx.lineTo(X(ring[i]), Y(ring[i + 1])); else lctx.moveTo(X(ring[i]), Y(ring[i + 1]));
          }
          lctx.closePath();
        }
      };
      var a;
      lctx.lineJoin = "round";
      // 1. a line around every area; the fills below hide all of it except the coast
      lctx.strokeStyle = "rgba(" + col.text + ",.42)"; lctx.lineWidth = 2.4;
      for (a = 0; a < land.length; a++) { trace(land[a]); lctx.stroke(); }
      // 2. the land itself, a shade off the background
      for (a = 0; a < land.length; a++) {
        trace(land[a]);
        lctx.fillStyle = "rgb(" + col.bg + ")"; lctx.fill("evenodd");
        lctx.fillStyle = "rgba(" + col.text + ",.065)"; lctx.fill("evenodd");
      }
      // 3. the borders between planning areas
      lctx.strokeStyle = "rgba(" + col.text + ",.1)"; lctx.lineWidth = 1;
      for (a = 0; a < land.length; a++) { trace(land[a]); lctx.stroke(); }
    }

    // faint graph-paper dots behind everything
    function buildGrid() {
      grid.width = canvas.width; grid.height = canvas.height;
      dctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      dctx.clearRect(0, 0, W, H);
      dctx.fillStyle = "rgba(" + col.text + ",.13)";
      var g = clamp(W / 34, 14, 24);
      for (var y = g / 2; y < H; y += g) for (var x = g / 2; x < W; x += g) dctx.fillRect(x - 0.5, y - 0.5, 1, 1);
    }

    // a soft halo under the taxis: where they are dense, the island glows
    function buildGlow() {
      glow.width = canvas.width; glow.height = canvas.height;
      gctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      gctx.clearRect(0, 0, W, H);
      if (!cur) return;
      var r = Math.max(2.6, W / 190);
      gctx.fillStyle = "rgba(" + col.accent + ",.02)";
      for (var i = 0; i < cur.n; i++) { gctx.beginPath(); gctx.arc(cur.x[i], cur.y[i], r, 0, 7); gctx.fill(); }
    }

    // the forecast areas: icons where there is room, small dots elsewhere
    function buildNodes() {
      var fc = data.forecast;
      nodes = AREAS.map(function (a) {
        var text = fc ? fc.map[a[0]] : null, kind = kindOf(text);
        return { name: a[0], x: X(a[2]), y: Y(a[1]), text: text, kind: kind, rank: kind ? RANK[kind] : 9, icon: false };
      });
      home = { name: NUS.name, x: X(NUS.lon), y: Y(NUS.lat), home: true };
      // venues with coming events; venues a few hundred metres apart share one pin
      pins = [];
      events.forEach(function (e) {
        var xy = EV.venues && EV.venues[e.venue];
        if (!xy) return;
        var x = X(xy[1]), y = Y(xy[0]), p = null;
        for (var i = 0; i < pins.length; i++) if (Math.abs(pins[i].x - x) + Math.abs(pins[i].y - y) < 12) p = pins[i];
        if (!p) { p = { pin: true, x: x, y: y, venues: [], list: [] }; pins.push(p); }
        if (p.venues.indexOf(e.venue) < 0) p.venues.push(e.venue);
        p.list.push(e);
      });
      pins.forEach(function (p) {
        p.name = p.venues.join(" and ");
        p.text = when(p.list[0].start, p.list[0].end, today) + ": " + p.list[0].name + (p.list.length > 1 ? " (and " + (p.list.length - 1) + " more)" : "");
      });
      var placed = [home].concat(pins), minD = iconSize * 2.5;
      nodes.slice().sort(function (a, b) { return a.rank - b.rank || a.x - b.x; }).forEach(function (n) {
        if (!n.kind) return;
        for (var i = 0; i < placed.length; i++) {
          var dx = placed[i].x - n.x, dy = placed[i].y - n.y;
          if (dx * dx + dy * dy < minD * minD) return;
        }
        n.icon = true; placed.push(n);
      });
      tour = pins.concat(nodes.filter(function (n) { return n.icon; }).sort(function (a, b) { return a.rank - b.rank || a.x - b.x; }));
      tourNode = null; tourAt = 0;
    }

    /* ---- drawing --------------------------------------------------------- */
    function strokeIcon(list, lw) {
      ctx.lineWidth = lw;
      for (var i = 0; i < list.length; i++) ctx.stroke(paths[list[i]] || (paths[list[i]] = new Path2D(list[i])));
    }
    function drawIcon(kind, x, y, s) {
      var k = s / 24, lw = 1.25 / k;
      ctx.save();
      ctx.translate(x - s / 2, y - s / 2); ctx.scale(k, k);
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      if (kind === "partly" || kind === "partlyNight") {
        ctx.save(); ctx.translate(0, -1.5); ctx.scale(0.62, 0.62);
        strokeIcon(kind === "partly" ? ICON.fair : ICON.night, lw / 0.62);
        ctx.restore();
        ctx.save(); ctx.translate(6, 7); ctx.scale(0.74, 0.74);
        var c = paths[ICON.cloud[0]] || (paths[ICON.cloud[0]] = new Path2D(ICON.cloud[0]));
        ctx.fillStyle = "rgb(" + col.bg + ")"; ctx.fill(c);
        ctx.lineWidth = lw / 0.74; ctx.stroke(c);
        ctx.restore();
      } else {
        strokeIcon(ICON[kind] || ICON.cloud, lw);
      }
      ctx.restore();
    }
    function tint(kind) {
      return kind === "thunder" ? col.accent : kind === "rain" ? col.teal : col.text;
    }

    function dots(set, a, now) {
      if (!set || a <= 0) return;
      var ds = Math.max(1.4, W / 460), h = ds / 2;
      ctx.fillStyle = "rgb(" + col.accent + ")";
      for (var b = 0; b < 5; b++) {
        ctx.globalAlpha = a * (reduce ? 0.8 : 0.62 + 0.32 * Math.sin(now / 650 + b * 1.2566));
        ctx.beginPath();
        for (var i = b; i < set.n; i += 5) ctx.rect(set.x[i] - h, set.y[i] - h, ds, ds);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    function draw(now) {
      if (!W) return;
      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(grid, 0, 0, W, H);
      if (land) ctx.drawImage(landC, 0, 0, W, H);

      // taxis
      var k = prev ? clamp((now - fadeAt) / 1400, 0, 1) : 1;
      if (k >= 1) prev = null;
      ctx.globalAlpha = prev ? 0.35 + 0.65 * k : 1;
      ctx.drawImage(glow, 0, 0, W, H);
      ctx.globalAlpha = 1;
      dots(prev, 1 - k, now);
      dots(cur, k, now);

      // rain falling now
      if (data.rain) {
        for (var r = 0; r < data.rain.list.length; r++) {
          var st = data.rain.list[r];
          if (!(st.v > 0)) continue;
          var rx = X(st.lon), ry = Y(st.lat);
          if (rx < 0 || rx > W || ry < 0 || ry > H) continue;
          ctx.fillStyle = "rgba(" + col.teal + ",.9)";
          ctx.beginPath(); ctx.arc(rx, ry, 2, 0, 7); ctx.fill();
          if (reduce) continue;
          var reach = 9 + Math.min(st.v, 5) * 3.5;
          for (var q = 0; q < 2; q++) {
            var ph = (now / 2000 + r * 0.37 + q * 0.5) % 1;
            ctx.strokeStyle = "rgba(" + col.teal + "," + (1 - ph) * 0.7 + ")";
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.arc(rx, ry, 2 + ph * reach, 0, 7); ctx.stroke();
          }
        }
      }

      // the tour: every few seconds another area names itself
      if (!reduce && tour.length && now > tourAt) {
        tourNode = tour[(tour.indexOf(tourNode) + 1) % tour.length];
        tourAt = now + 3400;
      }
      if (picked && now > pickedUntil) picked = null;
      var active = hover || picked || (pointerIn ? null : tourNode);

      // forecast areas
      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        if (!n.icon) {
          ctx.fillStyle = "rgba(" + (n.kind ? tint(n.kind) : col.text) + "," + (n.kind ? 0.75 : 0.3) + ")";
          ctx.beginPath(); ctx.arc(n.x, n.y, 1.7, 0, 7); ctx.fill();
          continue;
        }
        ctx.fillStyle = "rgba(" + col.bg + ",.86)";
        ctx.beginPath(); ctx.arc(n.x, n.y, iconSize * 0.78, 0, 7); ctx.fill();
        ctx.strokeStyle = "rgba(" + col.text + "," + (n === active ? 0.9 : 0.2) + ")";
        ctx.lineWidth = n === active ? 1.3 : 1;
        ctx.beginPath(); ctx.arc(n.x, n.y, iconSize * 0.78, 0, 7); ctx.stroke();
        ctx.strokeStyle = "rgb(" + tint(n.kind) + ")";
        if (canPath) drawIcon(n.kind, n.x, n.y, iconSize);
      }
      if (active && !active.icon && !active.home && !active.pin) {
        ctx.strokeStyle = "rgba(" + col.text + ",.9)"; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(active.x, active.y, 5.5, 0, 7); ctx.stroke();
      }

      // venues with coming events: amber diamonds
      for (var v = 0; v < pins.length; v++) {
        var pn = pins[v], pr = clamp(W / 120, 4, 6);
        if (!reduce) {
          var ep = ((now + v * 700) % 2600) / 2600;
          ctx.strokeStyle = "rgba(" + col.accent + "," + (1 - ep) * 0.7 + ")"; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.arc(pn.x, pn.y, pr + ep * 13, 0, 7); ctx.stroke();
        }
        ctx.save(); ctx.translate(pn.x, pn.y); ctx.rotate(Math.PI / 4);
        ctx.fillStyle = "rgb(" + col.bg + ")"; ctx.fillRect(-pr - 1.8, -pr - 1.8, 2 * pr + 3.6, 2 * pr + 3.6);
        ctx.fillStyle = "rgb(" + col.accent + ")"; ctx.fillRect(-pr, -pr, 2 * pr, 2 * pr);
        ctx.restore();
        if (pn === active) {
          ctx.strokeStyle = "rgba(" + col.text + ",.9)"; ctx.lineWidth = 1.3;
          ctx.beginPath(); ctx.arc(pn.x, pn.y, pr * 1.6 + 4, 0, 7); ctx.stroke();
        }
      }

      // home
      if (home) {
        if (!reduce) {
          var hp = (now % 2400) / 2400;
          ctx.strokeStyle = "rgba(" + col.teal + "," + (1 - hp) * 0.75 + ")"; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.arc(home.x, home.y, 3 + hp * 13, 0, 7); ctx.stroke();
        }
        ctx.fillStyle = "rgb(" + col.bg + ")";
        ctx.beginPath(); ctx.arc(home.x, home.y, 4.6, 0, 7); ctx.fill();
        ctx.fillStyle = "rgb(" + col.teal + ")";
        ctx.beginPath(); ctx.arc(home.x, home.y, 3.1, 0, 7); ctx.fill();
        ctx.font = "500 " + clamp(W / 62, 9, 11) + "px 'JetBrains Mono', ui-monospace, monospace";
        ctx.textAlign = "right"; ctx.textBaseline = "middle";
        ctx.fillStyle = "rgb(" + col.teal + ")";
        ctx.fillText("NUS", home.x - 9, home.y + 0.5);
      }

      // scale (left out on a phone, where it would sit under the southern icons)
      if (W >= 420) {
        var bar = KM10 * sc, by = H - 12;
        ctx.strokeStyle = "rgba(" + col.text + ",.45)"; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(12, by - 4); ctx.lineTo(12, by); ctx.lineTo(12 + bar, by); ctx.lineTo(12 + bar, by - 4); ctx.stroke();
        ctx.font = "400 " + clamp(W / 68, 8.5, 10) + "px 'JetBrains Mono', ui-monospace, monospace";
        ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
        ctx.fillStyle = "rgba(" + col.text + ",.55)";
        ctx.fillText("10 KM", 18 + bar, by + 1);
      }

      placeTip(active);
    }

    function placeTip(n) {
      if (!tip) return;
      if (!n) { tip.hidden = true; return; }
      var key = n.name + "|" + (n.text || "");
      if (tip.dataset.for !== key) {
        tip.textContent = n.home ? "National University of Singapore" : n.name;
        if (n.text) { var s = document.createElement("small"); s.textContent = plain(n.text); tip.appendChild(s); }
        tip.dataset.for = key;
      }
      tip.hidden = false;
      var half = tip.offsetWidth / 2 + 4;
      tip.style.left = clamp(n.x, Math.min(half, W / 2), Math.max(W - half, W / 2)) + "px";
      tip.style.top = Math.max(n.y, 46) + "px";
    }

    function frame(now) {
      if (!running) return;
      if (now - lastDraw >= 30) { lastDraw = now; draw(now); }
      raf = requestAnimationFrame(frame);
    }
    function start() { if (running) return; running = true; raf = requestAnimationFrame(frame); }
    function stop() { running = false; cancelAnimationFrame(raf); }
    function refresh() { if (!running) draw(performance.now()); }

    /* ---- pointer --------------------------------------------------------- */
    var pointerIn = false;
    function nearest(ev, reach) {
      var b = canvas.getBoundingClientRect(), x = ev.clientX - b.left, y = ev.clientY - b.top;
      var best = null, bd = reach * reach, list = nodes.concat(pins, home ? [home] : []);
      for (var i = 0; i < list.length; i++) {
        var d = (list[i].x - x) * (list[i].x - x) + (list[i].y - y) * (list[i].y - y);
        if (d < bd) { bd = d; best = list[i]; }
      }
      return best;
    }
    canvas.addEventListener("pointermove", function (ev) {
      if (ev.pointerType === "touch") return;
      pointerIn = true; hover = nearest(ev, 17);
      canvas.style.cursor = hover ? "help" : "";
      refresh();
    });
    canvas.addEventListener("pointerleave", function () { pointerIn = false; hover = null; canvas.style.cursor = ""; refresh(); });
    canvas.addEventListener("pointerdown", function (ev) {
      var n = nearest(ev, ev.pointerType === "touch" ? 26 : 17);
      picked = n; pickedUntil = performance.now() + 4500;
      refresh();
    });

    /* ---- the figures beside the map -------------------------------------- */
    function showTaxi() {
      var t = data.taxi; if (!t) return;
      set("taxis", t.n.toLocaleString("en-SG"));
      set("taxisNote", "available for hire" + (clock(t.time) ? ", as of " + clock(t.time) : ""));
    }
    function showTemp() {
      var t = data.temp; if (!t) return;
      var lo = Infinity, hi = -Infinity, sum = 0;
      t.list.forEach(function (s) { sum += s.v; if (s.v < lo) lo = s.v; if (s.v > hi) hi = s.v; });
      set("temp", (sum / t.list.length).toFixed(1) + " °C");
      set("tempNote", lo.toFixed(1) + " to " + hi.toFixed(1) + " °C at " + t.list.length + " stations");
    }
    function showRain() {
      var r = data.rain; if (!r) return;
      var wet = r.list.filter(function (s) { return s.v > 0; }).sort(function (a, b) { return b.v - a.v; });
      if (!wet.length) {
        set("rain", "Dry");
        set("rainNote", "no rain at " + r.list.length + " stations in the last 5 minutes");
      } else {
        set("rain", "Raining");
        set("rainNote", "at " + wet.length + " of " + r.list.length + " stations, heaviest at " + wet[0].name);
      }
    }
    function showEvents() {
      var box = root.querySelector("[data-sg-events]"), list = box && box.querySelector("ol");
      if (!events.length) {
        set("evDate", "–"); set("evNote", "no listed events at the moment");
        if (box) box.hidden = true;
        return;
      }
      var first = events[0];
      set("evDate", first.start <= today ? "On now" : when(first.start, first.end, today));
      set("evNote", first.name + ", " + first.venue);
      if (!list) return;
      list.innerHTML = "";
      events.forEach(function (e) {
        var li = document.createElement("li"), a = document.createElement(e.url ? "a" : "div");
        if (e.url) { a.href = e.url; a.target = "_blank"; a.rel = "noopener"; }
        [["time", when(e.start, e.end, today)], ["b", e.name], ["span", e.venue]].forEach(function (part) {
          var el = document.createElement(part[0]); el.textContent = part[1]; a.appendChild(el);
        });
        li.appendChild(a); list.appendChild(li);
      });
      var d = /^(\d{4})-(\d\d)-(\d\d)/.exec(EV.asOf || "");
      set("evSource", (EV.source || "") + (d ? ", as listed on " + +d[3] + " " + MONTH[+d[2] - 1] + " " + d[1] : ""));
      box.hidden = false;
    }
    function showForecast() {
      var fc = data.forecast; if (!fc) return;
      var groups = {}, total = 0;
      AREAS.forEach(function (a) {
        var t = fc.map[a[0]]; if (!t) return;
        var label = plain(t);
        (groups[label] = groups[label] || { label: label, n: 0, rank: RANK[kindOf(t)] }).n++; total++;
      });
      var list = Object.keys(groups).map(function (k) { return groups[k]; }).sort(function (a, b) { return b.n - a.n; });
      if (!list.length) return;
      var top = list[0];
      var s = sentence(top.label) + (top.n === total ? " across the island" : " in " + top.n + " of " + total + " areas");
      if (list.length > 1) {
        var rest = list.slice(1).sort(function (a, b) { return a.rank - b.rank || b.n - a.n; })[0];
        s += ", " + rest.label.toLowerCase() + " in " + rest.n;
      }
      set("outlook", s + ".");
      var a = hour(fc.start), b = hour(fc.end);
      set("period", "Two-hour forecast" + (a && b ? ", " + a + " to " + b : ""));
    }
    function showStatus() {
      var failed = feeds.filter(function (f) { return f.failed; }).length;
      var any = feeds.some(function (f) { return f.ok; });
      var s;
      if (!any) s = failed ? "The live feeds are not answering right now." : "Reading the live feeds.";
      else s = "Updated " + clock(lastOk) + " SGT." + (failed ? " Some feeds are not answering, so their figures show the last reading." : "");
      set("status", s);
      if (!data.forecast && feeds[1].failed) set("outlook", "The forecast is not available at the moment.");
      root.classList.toggle("is-live", any);
    }

    function apply(key, val) {
      data[key] = val;
      lastOk = Date.now();
      if (key === "taxi") {
        prev = cur; cur = project(val.pts); fadeAt = performance.now();
        if (reduce) prev = null;
        buildGlow(); showTaxi();
      } else if (key === "forecast") { buildNodes(); showForecast(); }
      else if (key === "rain") showRain();
      else if (key === "temp") showTemp();
      showStatus();
      refresh();
    }

    /* ---- reading on a schedule, one request at a time --------------------- */
    var feeds = [
      { key: "taxi", every: 60000, urls: [V1 + "transport/taxi-availability"], parse: parseTaxi },
      { key: "forecast", every: 600000, urls: [V2 + "two-hr-forecast", V1 + "environment/2-hour-weather-forecast"], parse: parseForecast },
      { key: "rain", every: 300000, urls: [V2 + "rainfall", V1 + "environment/rainfall"], parse: parseStations },
      { key: "temp", every: 300000, urls: [V2 + "air-temperature", V1 + "environment/air-temperature"], parse: parseStations },
    ];
    feeds.forEach(function (f) { f.next = 0; f.busy = false; f.ok = false; f.failed = false; });

    function load(f, i) {
      f.busy = true;
      getJson(f.urls[i]).then(f.parse).then(function (val) {
        f.busy = false; f.ok = true; f.failed = false; f.next = Date.now() + f.every;
        apply(f.key, val);
      }).catch(function () {
        if (i + 1 < f.urls.length) { setTimeout(function () { load(f, i + 1); }, 1500); return; }
        f.busy = false; f.failed = true; f.next = Date.now() + Math.min(f.every, 45000);
        showStatus();
      });
    }
    function tick() {
      set("clock", clock() ? clock() + " SGT" : "");
      if (!onScreen || document.hidden) return;
      var now = Date.now();
      for (var i = 0; i < feeds.length; i++) {
        if (!feeds[i].busy && feeds[i].next <= now) { load(feeds[i], 0); return; }
      }
    }

    /* ---- start ----------------------------------------------------------- */
    window.addEventListener("resize", resize);
    document.addEventListener("themechange", function () { col = readColors(); buildGrid(); buildLand(); buildGlow(); refresh(); });
    document.addEventListener("visibilitychange", function () { if (document.hidden) stop(); else if (onScreen && !reduce) start(); });

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) {
        onScreen = en[0].isIntersecting;
        if (onScreen) { if (!W) resize(); tick(); if (!reduce) start(); else refresh(); }
        else stop();
      }, { rootMargin: "200px" }).observe(root);
    } else { onScreen = true; if (!reduce) start(); }

    resize();
    showStatus();
    showEvents();
    tick();
    setInterval(tick, 1700);

    // the island's outline: a small file of this site, read once
    fetch(LAND_URL).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); }).then(function (j) {
      var o = j.origin, s = j.scale;
      land = j.areas.map(function (a) {
        return a.p.map(function (ring) {
          var out = new Float32Array(ring.length);
          for (var i = 0; i < ring.length; i += 2) { out[i] = o[0] + ring[i] / s; out[i + 1] = o[1] + ring[i + 1] / s; }
          return out;
        });
      });
      buildLand(); refresh();
    }).catch(function () { /* no outline: the taxis still trace the island */ });

    return {
      state: function () {
        return {
          size: [W, H], taxis: cur ? cur.n : 0, icons: tour.length, events: events.length, pins: pins.length, onScreen: onScreen, running: running,
          feeds: feeds.map(function (f) { return f.key + ":" + (f.ok ? "ok" : f.failed ? "failed" : "waiting"); }),
        };
      },
    };
  };
})();
