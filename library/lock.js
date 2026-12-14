/* ==========================================================================
   DeFi Library: the password screen.

   The two lists go online only in encrypted form (papers.enc.json and
   working.enc.json, written by tools/8_lock.py). This script asks for the
   password, opens the files in the reader's browser, and then starts the page:
   library.js, network.js and the alerts. The password itself is nowhere in the
   site's files. After a right password the key is kept for this browser tab
   only, so going back and forth does not ask again.
   ========================================================================== */
(function () {
  "use strict";

  // Raise this number after every run of tools/8_lock.py, so browsers fetch the new files.
  var DATA_VERSION = 1;
  // The scripts of the page, started in this order once the lists are open.
  var SCRIPTS = [
    { src: "library.js?v=8" },
    { src: "network.js?v=2" },
    { src: "../js/alerts.js?v=1", data: { list: "library", popup: "" } }
  ];
  var KEEP = "defi-library-key";

  var doc = document, root = doc.documentElement;
  var form = doc.getElementById("lockForm"), field = doc.getElementById("lockPass");
  var msg = doc.getElementById("lockMsg"), go = doc.getElementById("lockGo");
  var subtle = window.crypto && window.crypto.subtle;
  var files = null;

  var bytes = function (b64) {
    var s = atob(b64), out = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
    return out;
  };
  var text64 = function (buf) { return btoa(String.fromCharCode.apply(null, new Uint8Array(buf))); };
  var kept = {
    get: function () { try { return JSON.parse(sessionStorage.getItem(KEEP)); } catch (e) { return null; } },
    set: function (v) { try { sessionStorage.setItem(KEEP, JSON.stringify(v)); } catch (e) { /* private mode */ } },
    drop: function () { try { sessionStorage.removeItem(KEEP); } catch (e) { /* private mode */ } }
  };

  function load() {
    if (!files) {
      files = Promise.all(["papers.enc.json", "working.enc.json"].map(function (f) {
        return fetch(f + "?v=" + DATA_VERSION).then(function (r) {
          if (!r.ok) throw new Error("file");
          return r.json();
        });
      }));
      files.catch(function () { files = null; });      // a failed download is tried again
    }
    return files;
  }

  function derive(password, f) {
    return subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]).then(function (k) {
      return subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: bytes(f.salt), iterations: f.iterations }, k, 256);
    });
  }

  // every file of one lock run shares its salt, so one key opens them all; a wrong key fails here
  function open(bits, list) {
    return subtle.importKey("raw", bits, "AES-GCM", false, ["decrypt"]).then(function (key) {
      return Promise.all(list.map(function (f) {
        return subtle.decrypt({ name: "AES-GCM", iv: bytes(f.iv) }, key, bytes(f.data)).then(function (buf) {
          var s = new TextDecoder().decode(buf);
          return JSON.parse(s.slice(s.indexOf("{"), s.lastIndexOf("}") + 1));
        });
      }));
    });
  }

  function start(lists) {
    window.LIBRARY = lists[0];
    window.LIBRARY_WP = lists[1];
    doc.removeEventListener("click", theme);           // library.js takes the theme button over
    root.classList.remove("is-locked");
    doc.getElementById("libLock").remove();
    SCRIPTS.forEach(function (s) {
      var el = doc.createElement("script");
      el.src = s.src;
      el.async = false;                                // keep the order
      Object.keys(s.data || {}).forEach(function (k) { el.dataset[k] = s.data[k]; });
      doc.body.appendChild(el);
    });
    window.scrollTo(0, 0);
  }

  function say(t) { msg.textContent = t; }
  function busy(on) { go.disabled = on; field.readOnly = on; }

  // the theme button works on the password screen too
  function theme(ev) {
    if (!ev.target.closest || !ev.target.closest("#themeBtn")) return;
    var t = root.dataset.theme === "light" ? "dark" : "light";
    root.dataset.theme = t;
    try { localStorage.setItem("theme", t); } catch (e) { /* private mode */ }
  }
  doc.addEventListener("click", theme);

  if (!subtle || !window.TextDecoder) {
    say("This browser cannot open the library. Please use a current version of Chrome, Edge, Firefox or Safari.");
    go.disabled = true;
    return;
  }

  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var password = field.value.trim();
    if (!password) { say("Please enter the password."); field.focus(); return; }
    busy(true); say("Opening the library…");
    load().then(function (list) {
      return derive(password, list[0]).then(function (bits) {
        return open(bits, list).then(function (lists) {
          kept.set({ salt: list[0].salt, key: text64(bits) });
          start(lists);
        }, function () {
          busy(false); say("That password does not open the library. Please try again.");
          field.focus(); field.select();
        });
      });
    }).catch(function () {
      busy(false); say("The library could not be loaded. Please check your connection and try again.");
    });
  });

  // a key kept from earlier in this tab opens the page at once, unless the files were locked again since
  var old = kept.get();
  if (old && old.key) {
    busy(true);
    load().then(function (list) {
      if (old.salt !== list[0].salt) throw new Error("new password");
      return open(bytes(old.key), list).then(start);
    }).catch(function () { kept.drop(); busy(false); });
  }
})();
