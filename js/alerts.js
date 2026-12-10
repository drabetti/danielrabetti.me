/* ==========================================================================
   Email alerts for Ledger Lines and the DeFi Library: the sign-up form (a
   pop-up on the blog and library pages, and the "Email me" buttons), and the
   page alerts/ that confirms and unsubscribes from the links in the emails.

   Sign-ups go to a Google Apps Script in the author's Google account
   (alerts/script/Code.gs), which keeps the list and sends the emails from his
   Gmail. Its web address is ALERTS_URL below; while it is empty the sign-up
   is switched off and no button or pop-up appears.

   A page loads this file with:
     <script src="../js/alerts.js?v=N" data-list="ledger" data-popup></script>
   data-list  the alert ticked first: "ledger" (articles) or "library" (papers)
   data-popup the form opens by itself on a first visit ("Not now" is remembered)
   data-page="alerts" on the page alerts/ only
   ========================================================================== */
(function () {
  "use strict";

  // The web app address of the alerts script ("https://script.google.com/macros/s/.../exec").
  var ALERTS_URL = "";

  var doc = document, root = doc.documentElement;
  var me = doc.currentScript || {}, cfg = me.dataset || {};
  var local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  // a trial on this computer only: library/?alerts-test shows the form and every request succeeds
  var test = local && /[?&]alerts-test\b/.test(location.search);
  var on = !!ALERTS_URL || test;
  var status = doc.getElementById("alertsStatus");
  if (!on) {
    if (status) status.textContent = "Email alerts are not running yet. Please come back soon.";
    return;
  }
  root.classList.add("alerts-on");

  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } },
  };
  var DAY = 24 * 3600 * 1000;

  // ---- talking to the script
  function send(data) {
    if (test) {
      return new Promise(function (ok) {
        setTimeout(function () {
          ok(data.action === "confirm" ? { ok: true, message: "Thank you. Your email alerts are confirmed. (test)" }
            : data.action === "unsubscribe" ? { ok: true, message: "You are unsubscribed and will receive no further alerts. (test)" } : { ok: true });
        }, 500);
      });
    }
    // a plain-text body keeps the browser from asking the script for permission first
    return fetch(ALERTS_URL, { method: "POST", body: JSON.stringify(data) }).then(function (r) { return r.json(); });
  }

  // ---- the form
  var X = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';
  var privacy = cfg.page === "alerts" ? "#privacy" : "../alerts/#privacy";
  var box = doc.createElement("dialog");
  box.className = "alerts";
  box.setAttribute("aria-labelledby", "alertsTitle");
  box.innerHTML =
    '<form class="alerts__form" novalidate>' +
      '<button type="button" class="iconbtn alerts__close" data-later aria-label="Close">' + X + "</button>" +
      '<p class="eyebrow">Email alerts</p>' +
      '<h2 class="alerts__title" id="alertsTitle">Get the next one by email</h2>' +
      '<p class="alerts__lede">A short email when a new Ledger Lines article is published or new papers enter the DeFi Library. Nothing else.</p>' +
      '<label class="alerts__field"><span>Name</span><input name="name" autocomplete="name" maxlength="120" required></label>' +
      '<label class="alerts__field"><span>Email</span><input name="email" type="email" autocomplete="email" maxlength="200" required></label>' +
      '<label class="alerts__field"><span>Institution</span><input name="institution" autocomplete="organization" maxlength="200" required></label>' +
      '<fieldset class="alerts__lists"><legend>Send me</legend>' +
        '<label><input type="checkbox" name="ledger"> New Ledger Lines articles</label>' +
        '<label><input type="checkbox" name="library"> New papers in the DeFi Library</label>' +
      "</fieldset>" +
      '<label class="alerts__hp" aria-hidden="true">Website <input name="website" tabindex="-1" autocomplete="off"></label>' +
      '<p class="alerts__note">I use these details only to send the alerts you choose, and every email has a link to unsubscribe. <a href="' + privacy + '">Privacy note</a></p>' +
      '<p class="alerts__msg" role="status" aria-live="polite"></p>' +
      '<div class="alerts__actions"><button type="submit" class="btn btn--solid">Sign up</button><button type="button" class="btn btn--line" data-later>Not now</button></div>' +
    "</form>" +
    '<div class="alerts__done" hidden>' +
      '<button type="button" class="iconbtn alerts__close" data-close aria-label="Close">' + X + "</button>" +
      '<p class="eyebrow">Email alerts</p>' +
      '<h2 class="alerts__title">Almost done</h2>' +
      "<p>Check your inbox for an email from Daniel Rabetti and click its link to confirm. If it has not arrived in a few minutes, please look in your spam folder.</p>" +
      '<div class="alerts__actions"><button type="button" class="btn btn--line" data-close>Close</button></div>' +
    "</div>";
  doc.body.appendChild(box);
  var form = box.querySelector("form"), done = box.querySelector(".alerts__done"), msg = box.querySelector(".alerts__msg");
  var submit = form.querySelector('[type="submit"]');
  var later = false;              // closed with "Not now", the cross or Escape

  function open(which) {
    form.hidden = false; done.hidden = true; msg.textContent = "";
    var pick = which || cfg.list;
    if (pick) form.elements[pick === "library" ? "library" : "ledger"].checked = true;
    if (!form.elements.ledger.checked && !form.elements.library.checked) form.elements.ledger.checked = form.elements.library.checked = true;
    later = true;
    if (box.showModal) box.showModal(); else box.setAttribute("open", "");
    setTimeout(function () { (form.elements.name.value ? submit : form.elements.name).focus(); }, 30);
  }
  function close() { if (box.close) box.close(); else box.removeAttribute("open"); }
  box.addEventListener("close", function () { if (later) store.set("alerts", "later:" + Date.now()); });
  box.addEventListener("click", function (ev) {
    if (ev.target === box || (ev.target.closest && ev.target.closest("[data-later],[data-close]"))) close();
  });

  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var f = form.elements;
    var data = { name: f.name.value.trim(), email: f.email.value.trim(), institution: f.institution.value.trim(),
      ledger: f.ledger.checked, library: f.library.checked, website: f.website.value };
    if (!data.name || !data.institution || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email)) {
      msg.textContent = "Please fill in your name, a valid email address and your institution.";
      return;
    }
    if (!data.ledger && !data.library) { msg.textContent = "Please choose at least one kind of alert."; return; }
    submit.disabled = true; msg.textContent = "Signing you up…";
    send(data).then(function (r) {
      if (r && r.ok) {
        later = false;
        store.set("alerts", "signed-up:" + Date.now());
        form.hidden = true; done.hidden = false;
        done.querySelector("button.btn").focus();
      } else {
        msg.textContent = (r && r.message) || "The sign-up did not go through. Please try again later.";
      }
    }).catch(function () {
      msg.textContent = "The sign-up could not reach the server. Please try again later.";
    }).then(function () { submit.disabled = false; });
  });

  // the "Email me" buttons
  doc.addEventListener("click", function (ev) {
    var b = ev.target.closest && ev.target.closest("[data-alerts-open]");
    if (b) { ev.preventDefault(); open(b.getAttribute("data-alerts-open")); }
  });

  // the pop-up on a first visit: never again after a sign-up, not for 60 days after "Not now"
  if (cfg.popup !== undefined && !(window.matchMedia && matchMedia("print").matches)) {
    var seen = /^(later|signed-up):(\d+)$/.exec(store.get("alerts") || "");
    var quiet = seen && (seen[1] === "signed-up" || Date.now() - Number(seen[2]) < 60 * DAY);
    if (!quiet || test && /[?&]alerts-test=popup\b/.test(location.search)) setTimeout(function () { if (!box.open) open(); }, 1500);
  }

  // ---- the page alerts/: confirm and unsubscribe from the links in the emails
  if (cfg.page === "alerts" && status) {
    var q = new URLSearchParams(location.search);
    var say = function (text, ok) { status.textContent = text; status.className = "alerts-status" + (ok === false ? " is-bad" : ok ? " is-good" : ""); };
    var tidy = function () { if (history.replaceState) history.replaceState(null, "", location.pathname + (test ? "?alerts-test" : "")); };
    if (q.get("confirm")) {
      say("Confirming your alerts…");
      send({ action: "confirm", token: q.get("confirm") }).then(function (r) {
        say(r.message || (r.ok ? "Your email alerts are confirmed." : "This link did not work."), !!r.ok);
        if (r.ok) store.set("alerts", "signed-up:" + Date.now());
        tidy();
      }).catch(function () { say("The confirmation could not reach the server. Please try the link again later.", false); });
    } else if (q.get("unsubscribe")) {
      // a button, so that a mail scanner that opens the link does not unsubscribe anyone
      var token = q.get("unsubscribe");
      status.className = "alerts-status";
      status.innerHTML = "<span>Stop all email alerts to this address?</span> ";
      var b = doc.createElement("button");
      b.type = "button"; b.className = "btn btn--sm btn--solid"; b.textContent = "Unsubscribe";
      status.appendChild(b);
      b.addEventListener("click", function () {
        b.disabled = true;
        send({ action: "unsubscribe", token: token }).then(function (r) {
          say(r.message || (r.ok ? "You are unsubscribed." : "This link did not work."), !!r.ok);
          tidy();
        }).catch(function () { b.disabled = false; say("The request could not reach the server. Please try again later.", false); });
      });
    } else {
      status.hidden = true;
    }
  }
})();
