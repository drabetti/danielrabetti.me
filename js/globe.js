/* ==========================================================================
   Dotted globe of host cities. No dependencies.
   Land outlines are read from assets/land-110m.json (Natural Earth, via the
   public "world-atlas" package); if that file cannot be loaded the globe
   falls back to a plain latitude grid.
   ========================================================================== */
(function () {
  "use strict";

  // data-base on <html> is the path back to the site's top folder ("../" on the CV page)
  var LAND_URL = (document.documentElement.getAttribute("data-base") || "") + "assets/land-110m.json";
  var RAD = Math.PI / 180;

  function vec(lat, lon) {
    var p = lat * RAD, l = lon * RAD, c = Math.cos(p);
    return [c * Math.sin(l), Math.sin(p), c * Math.cos(l)];
  }

  /* ---- minimal TopoJSON decoder: returns polygons as arrays of rings ---- */
  function decodeLand(topo) {
    var tf = topo.transform || { scale: [1, 1], translate: [0, 0] };
    var arcs = topo.arcs.map(function (arc) {
      var x = 0, y = 0;
      return arc.map(function (p) {
        x += p[0]; y += p[1];
        return [x * tf.scale[0] + tf.translate[0], y * tf.scale[1] + tf.translate[1]];
      });
    });
    function ring(ids) {
      var out = [];
      ids.forEach(function (i) {
        var a = i < 0 ? arcs[~i].slice().reverse() : arcs[i];
        for (var k = out.length ? 1 : 0; k < a.length; k++) out.push(a[k]);
      });
      return out;
    }
    var polys = [];
    function add(g) {
      if (!g) return;
      if (g.type === "GeometryCollection") g.geometries.forEach(add);
      else if (g.type === "Polygon") polys.push(g.arcs.map(ring));
      else if (g.type === "MultiPolygon") g.arcs.forEach(function (p) { polys.push(p.map(ring)); });
    }
    add(topo.objects.land);
    return polys.map(function (rings) {
      var x0 = 180, x1 = -180, y0 = 90, y1 = -90;
      rings[0].forEach(function (p) {
        if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0];
        if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1];
      });
      return { rings: rings, box: [x0, y0, x1, y1] };
    });
  }

  function inRing(ring, x, y) {
    var inside = false;
    for (var i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      var xi = ring[i][0], yi = ring[i][1], xj = ring[j][0], yj = ring[j][1];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }

  function isLand(polys, lon, lat) {
    for (var i = 0; i < polys.length; i++) {
      var p = polys[i], b = p.box;
      if (lon < b[0] || lon > b[2] || lat < b[1] || lat > b[3]) continue;
      if (!inRing(p.rings[0], lon, lat)) continue;
      var hole = false;
      for (var h = 1; h < p.rings.length; h++) if (inRing(p.rings[h], lon, lat)) { hole = true; break; }
      if (!hole) return true;
    }
    return false;
  }

  // evenly spaced points on the sphere, kept where test(lon, lat) is true
  function sample(step, test) {
    var pts = [], row = 0;
    for (var lat = -60; lat <= 84; lat += step, row++) {
      var n = Math.max(1, Math.round((360 * Math.cos(lat * RAD)) / step));
      for (var i = 0; i < n; i++) {
        var lon = -180 + ((i + (row % 2 ? 0.5 : 0)) * 360) / n;
        if (test(lon, lat)) pts.push(vec(lat, lon));
      }
    }
    return pts;
  }

  function gridDots() {
    var pts = [];
    for (var lat = -75; lat <= 75; lat += 15)
      for (var lon = -180; lon < 180; lon += 3) pts.push(vec(lat, lon));
    for (var lon2 = -180; lon2 < 180; lon2 += 30)
      for (var lat2 = -75; lat2 <= 75; lat2 += 3) pts.push(vec(lat2, lon2));
    return pts;
  }

  /* ---------------------------------------------------------------------- */
  window.initGlobe = function (canvas, opts) {
    var ctx = canvas.getContext("2d");
    var tip = opts.tip;
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    var cities = opts.cities.map(function (c) {
      return { name: c.name, n: c.n, lat: c.lat, lon: c.lon, v: vec(c.lat, c.lon), flash: 0, sx: 0, sy: 0, z: -1 };
    });
    var home = cities.filter(function (c) { return c.name === opts.home; })[0] || null;
    var others = cities.filter(function (c) { return c !== home; });
    var weights = others.map(function (c) { return Math.sqrt(c.n); });
    var wsum = weights.reduce(function (a, b) { return a + b; }, 0);

    var size = 0, dpr = 1, R = 0, cx = 0, cy = 0;
    var lon0 = home ? home.lon - 18 : 90, lat0 = 16;
    var vLon = 0, vLat = 0;
    var dragging = false, lastX = 0, lastY = 0, travel = 0;
    var hover = null, selected = null, pointerIn = false;
    var dots = gridDots(), arcs = [], nextArc = 0;
    var running = false, raf = 0, last = 0;
    var col = readColors();
    var cl = 1, sl = 0, cp = 1, sp = 0;

    function readColors() {
      var cs = getComputedStyle(document.documentElement);
      var g = function (n) { return cs.getPropertyValue(n).trim(); };
      return { text: g("--rgb-text"), accent: g("--rgb-accent"), teal: g("--rgb-teal"), bg: g("--rgb-bg") };
    }

    function resize() {
      var w = canvas.clientWidth;
      if (!w) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      size = w;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(w * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      R = w * 0.4; cx = w / 2; cy = w / 2;
      if (!running) draw(performance.now());
    }

    // rotate a unit-ish vector into view space; returns [x, y, z] with z toward the viewer
    function rot(v) {
      var x1 = v[0] * cl - v[2] * sl;
      var z1 = v[0] * sl + v[2] * cl;
      return [x1, v[1] * cp - z1 * sp, v[1] * sp + z1 * cp];
    }

    function pickCity() {
      var r = Math.random() * wsum;
      for (var i = 0; i < others.length; i++) { r -= weights[i]; if (r <= 0) return others[i]; }
      return others[others.length - 1];
    }

    function spawnArc(now) {
      if (!home || !others.length) return;
      var to = pickCity();
      var d = home.v[0] * to.v[0] + home.v[1] * to.v[1] + home.v[2] * to.v[2];
      var om = Math.acos(Math.max(-1, Math.min(1, d)));
      if (om < 0.02) return;
      arcs.push({ to: to, om: om, so: Math.sin(om), t0: now, dur: 1500 + om * 700, lift: 0.07 + 0.3 * (om / Math.PI), hit: false });
    }

    function arcPoint(a, s) {
      var k1 = Math.sin((1 - s) * a.om) / a.so, k2 = Math.sin(s * a.om) / a.so;
      var h = 1 + a.lift * Math.sin(Math.PI * s);
      return rot([
        (home.v[0] * k1 + a.to.v[0] * k2) * h,
        (home.v[1] * k1 + a.to.v[1] * k2) * h,
        (home.v[2] * k1 + a.to.v[2] * k2) * h,
      ]);
    }

    var ease = function (t) { return t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t); };

    function draw(now) {
      var dt = Math.min(48, now - last || 16); last = now;

      if (!dragging) {
        if (!reduce && !hover && !pointerIn) lon0 += 0.0045 * dt;
        lon0 += vLon; lat0 += vLat;
        vLon *= 0.93; vLat *= 0.93;
      }
      if (lat0 > 62) lat0 = 62; if (lat0 < -40) lat0 = -40;
      cl = Math.cos(lon0 * RAD); sl = Math.sin(lon0 * RAD);
      cp = Math.cos(lat0 * RAD); sp = Math.sin(lat0 * RAD);

      ctx.clearRect(0, 0, size, size);

      // atmosphere
      var g = ctx.createRadialGradient(cx, cy, R * 0.86, cx, cy, R * 1.26);
      g.addColorStop(0, "rgba(" + col.accent + ",.20)");
      g.addColorStop(1, "rgba(" + col.accent + ",0)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(cx, cy, R * 1.26, 0, 7); ctx.fill();

      // body
      var b = ctx.createRadialGradient(cx - R * 0.45, cy - R * 0.5, R * 0.1, cx, cy, R);
      b.addColorStop(0, "rgba(" + col.bg + ",1)");
      b.addColorStop(1, "rgba(" + col.bg + ",1)");
      ctx.fillStyle = b;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();
      var sh = ctx.createRadialGradient(cx - R * 0.5, cy - R * 0.55, R * 0.05, cx, cy, R * 1.05);
      sh.addColorStop(0, "rgba(" + col.text + ",.10)");
      sh.addColorStop(1, "rgba(" + col.text + ",.015)");
      ctx.fillStyle = sh;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();
      ctx.strokeStyle = "rgba(" + col.text + ",.22)";
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.stroke();

      // land
      ctx.fillStyle = "rgb(" + col.text + ")";
      var ds = Math.max(1.3, size / 330);
      for (var i = 0; i < dots.length; i++) {
        var p = rot(dots[i]);
        if (p[2] <= 0.02) continue;
        ctx.globalAlpha = 0.12 + 0.6 * p[2];
        ctx.fillRect(cx + R * p[0] - ds / 2, cy - R * p[1] - ds / 2, ds, ds);
      }
      ctx.globalAlpha = 1;

      // arcs out of the home city
      if (!reduce && now > nextArc && arcs.length < 7) { spawnArc(now); nextArc = now + 420 + Math.random() * 520; }
      ctx.lineCap = "round";
      for (var a = arcs.length - 1; a >= 0; a--) {
        var arc = arcs[a], t = (now - arc.t0) / arc.dur;
        if (t > 1.7) { arcs.splice(a, 1); continue; }
        var head = ease(t), tail = ease((t - 0.7));
        if (head >= 1 && !arc.hit) { arc.hit = true; arc.to.flash = 1; }
        var steps = 44, prev = null;
        for (var s = 0; s <= steps; s++) {
          var u = tail + ((head - tail) * s) / steps;
          var q = arcPoint(arc, u);
          var vis = q[2] > 0 || q[0] * q[0] + q[1] * q[1] > 1;
          var pt = vis ? [cx + R * q[0], cy - R * q[1]] : null;
          if (prev && pt) {
            ctx.strokeStyle = "rgba(" + col.accent + "," + (0.12 + 0.8 * (s / steps)) + ")";
            ctx.lineWidth = 0.6 + 1.2 * (s / steps);
            ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(pt[0], pt[1]); ctx.stroke();
          }
          prev = pt;
        }
        if (prev && head < 1) {
          ctx.fillStyle = "rgb(" + col.accent + ")";
          ctx.beginPath(); ctx.arc(prev[0], prev[1], 2.2, 0, 7); ctx.fill();
        }
      }

      // cities
      for (var c = 0; c < cities.length; c++) {
        var city = cities[c], cv = rot(city.v);
        city.z = cv[2]; city.sx = cx + R * cv[0]; city.sy = cy - R * cv[1];
        city.flash *= 0.95;
        if (cv[2] <= 0.04) continue;
        var isHome = city === home;
        var rgb = isHome ? col.teal : col.accent;
        var r = (1.8 + Math.sqrt(city.n) * 0.85) * (0.55 + 0.45 * cv[2]) * Math.max(1, size / 520);
        var active = city === hover || city === selected;
        var fade = 0.3 + 0.7 * cv[2];
        ctx.fillStyle = "rgba(" + rgb + "," + (0.16 + 0.3 * city.flash) * fade + ")";
        ctx.beginPath(); ctx.arc(city.sx, city.sy, r * (2.3 + 2.4 * city.flash), 0, 7); ctx.fill();
        ctx.fillStyle = "rgba(" + rgb + "," + fade + ")";
        ctx.beginPath(); ctx.arc(city.sx, city.sy, r, 0, 7); ctx.fill();
        if (isHome && !reduce) {
          var ph = (now % 2400) / 2400;
          ctx.strokeStyle = "rgba(" + rgb + "," + (1 - ph) * 0.7 * fade + ")";
          ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.arc(city.sx, city.sy, r + ph * 16, 0, 7); ctx.stroke();
        }
        if (active) {
          ctx.strokeStyle = "rgb(" + col.text + ")";
          ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.arc(city.sx, city.sy, r + 5, 0, 7); ctx.stroke();
        }
      }

      placeTip();
    }

    function placeTip() {
      var c = hover || selected;
      if (!tip) return;
      if (!c || c.z <= 0.04) { tip.hidden = true; return; }
      tip.hidden = false;
      tip.style.left = c.sx + "px";
      tip.style.top = c.sy + "px";
      var label = c.n === 1 ? "1 event" : c.n + " events";
      var html = c.name + "<small>" + label + "</small>";
      if (tip.dataset.for !== c.name + c.n) { tip.innerHTML = html; tip.dataset.for = c.name + c.n; }
    }

    function frame(now) {
      if (!running) return;
      draw(now);
      raf = requestAnimationFrame(frame);
    }
    function start() { if (running) return; running = true; last = performance.now(); raf = requestAnimationFrame(frame); }
    function stop() { running = false; cancelAnimationFrame(raf); }

    function hit(x, y) {
      var best = null, bd = 18 * 18;
      for (var i = 0; i < cities.length; i++) {
        var c = cities[i];
        if (c.z <= 0.04) continue;
        var d = (c.sx - x) * (c.sx - x) + (c.sy - y) * (c.sy - y);
        if (d < bd) { bd = d; best = c; }
      }
      return best;
    }
    function local(ev) { var r = canvas.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; }

    canvas.addEventListener("pointerdown", function (ev) {
      dragging = true; travel = 0; lastX = ev.clientX; lastY = ev.clientY; vLon = vLat = 0;
      canvas.classList.add("is-dragging");
      try { canvas.setPointerCapture(ev.pointerId); } catch (e) {}
    });
    canvas.addEventListener("pointermove", function (ev) {
      pointerIn = true;
      if (dragging) {
        var dx = ev.clientX - lastX, dy = ev.clientY - lastY;
        lastX = ev.clientX; lastY = ev.clientY; travel += Math.abs(dx) + Math.abs(dy);
        var k = 1 / (R * RAD);
        vLon = -dx * k; vLat = dy * k;
        lon0 += vLon; lat0 += vLat;
        if (!running) draw(performance.now());
        return;
      }
      var p = local(ev);
      hover = hit(p[0], p[1]);
      canvas.classList.toggle("is-hover", !!hover);
      if (!running) draw(performance.now());
    });
    function release(ev) {
      if (!dragging) return;
      dragging = false;
      canvas.classList.remove("is-dragging");
      if (travel < 6) {
        var p = local(ev), c = hit(p[0], p[1]);
        selected = c;
        if (opts.onSelect) opts.onSelect(c ? c.name : null);
      }
      if (!running) draw(performance.now());
    }
    canvas.addEventListener("pointerup", release);
    canvas.addEventListener("pointercancel", function () { dragging = false; canvas.classList.remove("is-dragging"); });
    canvas.addEventListener("pointerleave", function () {
      pointerIn = false; hover = null; canvas.classList.remove("is-hover");
      if (!running) draw(performance.now());
    });

    window.addEventListener("resize", resize);
    document.addEventListener("themechange", function () { col = readColors(); if (!running) draw(performance.now()); });
    document.addEventListener("visibilitychange", function () { if (document.hidden) stop(); else if (onScreen && !reduce) start(); });

    var onScreen = false;
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) {
        onScreen = en[0].isIntersecting;
        if (onScreen && !reduce) start(); else stop();
        if (onScreen && reduce) draw(performance.now());
      }, { rootMargin: "120px" }).observe(canvas);
    } else if (!reduce) { onScreen = true; start(); }

    resize();

    fetch(LAND_URL)
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (topo) {
        var polys = decodeLand(topo);
        var pts = sample(1.75, function (lon, lat) { return isLand(polys, lon, lat); });
        if (pts.length > 500) { dots = pts; if (!running) draw(performance.now()); }
      })
      .catch(function () { /* keep the grid */ });

    return {
      select: function (name) {
        selected = cities.filter(function (c) { return c.name === name; })[0] || null;
        if (!running) draw(performance.now());
      },
    };
  };
})();
