/* ==========================================================================
   Auditing Prediction Markets: the password screen.

   The app goes online only in encrypted form (app.enc.json, written by
   tools/lock.py). This script asks for the password, opens the file in the
   reader's browser and puts the app in place of this page. The password itself
   is nowhere in the site's files. After a right password the key is kept for
   this browser tab only, so reloading the page does not ask again.
   ========================================================================== */
(function () {
  "use strict";

  // Raise this number after every run of tools/lock.py, so browsers fetch the new file.
  var DATA_VERSION = 4;
  var KEEP = "sow-audit-key";

  var doc = document;
  var form = doc.getElementById("lockForm"), field = doc.getElementById("lockPass");
  var msg = doc.getElementById("lockMsg"), go = doc.getElementById("lockGo");
  var subtle = window.crypto && window.crypto.subtle;
  var file = null;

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
    if (!file) {
      file = fetch("app.enc.json?v=" + DATA_VERSION).then(function (r) {
        if (!r.ok) throw new Error("file");
        return r.json();
      });
      file.catch(function () { file = null; });        // a failed download is tried again
    }
    return file;
  }

  function derive(password, f) {
    return subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]).then(function (k) {
      return subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: bytes(f.salt), iterations: f.iterations }, k, 256);
    });
  }

  // a wrong key fails at the decryption; the page is gzip-compressed inside the encryption
  function open(bits, f) {
    return subtle.importKey("raw", bits, "AES-GCM", false, ["decrypt"]).then(function (key) {
      return subtle.decrypt({ name: "AES-GCM", iv: bytes(f.iv) }, key, bytes(f.data));
    }).then(function (buf) {
      if (!f.gzip) return new TextDecoder().decode(buf);
      return new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"))).text();
    });
  }

  // the app replaces this page; the address (and a ?market= link) stays the same
  function start(html) {
    doc.open();
    doc.write(html);
    doc.close();
  }

  function say(t) { msg.textContent = t; }
  function busy(on) { go.disabled = on; field.readOnly = on; }

  if (!subtle || !window.TextDecoder || !window.DecompressionStream) {
    say("This browser cannot open the audit. Please use a current version of Chrome, Edge, Firefox or Safari.");
    go.disabled = true;
    return;
  }

  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var password = field.value.trim();
    if (!password) { say("Please enter the password."); field.focus(); return; }
    busy(true); say("Opening the audit…");
    load().then(function (f) {
      return derive(password, f).then(function (bits) {
        return open(bits, f).then(function (html) {
          kept.set({ salt: f.salt, key: text64(bits) });
          start(html);
        }, function () {
          busy(false); say("That password does not open the audit. Please try again.");
          field.focus(); field.select();
        });
      });
    }).catch(function () {
      busy(false); say("The audit could not be loaded. Please check your connection and try again.");
    });
  });

  // a key kept from earlier in this tab opens the page at once, unless the file was locked again since
  var old = kept.get();
  if (old && old.key) {
    busy(true); say("Opening the audit…");
    load().then(function (f) {
      if (old.salt !== f.salt) throw new Error("new password");
      return open(bytes(old.key), f).then(start);
    }).catch(function () { kept.drop(); busy(false); say(""); });
  }
})();
