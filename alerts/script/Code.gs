/* ==========================================================================
   Email alerts for Ledger Lines and the DeFi Library

   A Google Apps Script that lives in a Google Sheet. It
     1. receives sign-ups from the form on the website and sends each new
        subscriber an email with a link to confirm (doPost),
     2. confirms and unsubscribes people through the links in those emails,
        which open the page alerts/ on the website (doPost again),
     3. checks the website every few hours for new Ledger Lines articles and
        new DeFi Library papers and emails the subscribers who asked for them
        (checkForNews).

   Emails go out from the Gmail account that owns this script. A personal
   Gmail account can send to about 100 recipients a day from a script; emails
   that do not fit wait in the Outbox sheet and go out on a later run.

   Setup: see SETUP.md next to this file. Run setup() once after pasting.
   ========================================================================== */

const SITE = 'https://drabetti.github.io/danielrabetti.me/';
const SENDER_NAME = 'Daniel Rabetti';
const CHECK_EVERY_HOURS = 6;
const MAX_SIGNUPS_PER_HOUR = 20;     // a flood of fake sign-ups cannot use up the day's emails
const KEEP_FOR_CONFIRMATIONS = 10;   // alerts leave this many sends a day for confirmation emails
const MAX_PAPERS_IN_EMAIL = 25;      // a longer list ends with a link to the library

const SHEETS = {
  Subscribers: ['Signed up', 'Name', 'Email', 'Institution', 'Ledger Lines', 'DeFi Library', 'Status', 'Confirmed', 'Token'],
  Seen: ['First seen', 'List', 'Id', 'Title'],
  Outbox: ['Queued', 'Email', 'Subject', 'Html', 'Text', 'Status', 'Sent', 'Priority'],
  Log: ['Time', 'Event', 'Detail'],
};

/* ---- run once ----------------------------------------------------------- */

/** Creates the sheets, records what is on the website now (so nobody gets an
 *  email about old articles or papers), and starts the regular check. */
function setup() {
  Object.keys(SHEETS).forEach(sheet_);
  const items = fetchItems_();
  const seen = seenIds_();
  markSeen_(items.filter(i => !i.keys.some(k => seen.has(k))));
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === 'checkForNews')
    .forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('checkForNews').timeBased().everyHours(CHECK_EVERY_HOURS).create();
  log_('setup', items.length + ' articles and papers on the website recorded as already seen; checking every ' + CHECK_EVERY_HOURS + ' hours');
}

/* ---- the website talks to the script ------------------------------------ */

function doPost(e) {
  let out;
  try {
    const d = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (d.action === 'confirm') out = confirm_(String(d.token || ''));
    else if (d.action === 'unsubscribe') out = unsubscribe_(String(d.token || ''));
    else out = signUp_(d);
  } catch (err) {
    log_('error', 'doPost: ' + (err && err.stack || err));
    out = { ok: false, message: 'Something went wrong. Please try again later.' };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  return ContentService.createTextOutput('Email alerts for Ledger Lines and the DeFi Library. Sign up at ' + SITE);
}

function signUp_(d) {
  if (d.website) return { ok: true };                    // a hidden field that only bots fill in
  const name = clean_(d.name, 120), email = clean_(d.email, 200).toLowerCase(), inst = clean_(d.institution, 200);
  const ledger = d.ledger === true, library = d.library === true;
  if (!name || !inst || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return { ok: false, message: 'Please fill in your name, a valid email address and your institution.' };
  }
  if (!ledger && !library) return { ok: false, message: 'Please choose at least one kind of alert.' };

  const cache = CacheService.getScriptCache();
  const hour = 'signups:' + new Date().toISOString().slice(0, 13);
  const count = Number(cache.get(hour) || 0);
  if (count >= MAX_SIGNUPS_PER_HOUR) return { ok: false, message: 'Too many sign-ups at the moment. Please try again in an hour.' };
  cache.put(hour, String(count + 1), 3600);

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = sheet_('Subscribers');
    const day = 24 * 3600 * 1000;
    // a second request from the same address within a day updates the first one and sends no new email
    const recent = subscribers_().filter(s => s.email === email && s.status === 'pending' && Date.now() - s.signedUp < day).pop();
    if (recent) {
      sh.getRange(recent.row, 2, 1, 5).setValues([[name, email, inst, yesNo_(ledger), yesNo_(library)]]);
      return { ok: true };
    }
    const token = Utilities.getUuid();
    sh.appendRow([new Date(), name, email, inst, yesNo_(ledger), yesNo_(library), 'pending', '', token]);
    queue_(email, 'Please confirm your email alerts from ' + SENDER_NAME, confirmEmail_(name, ledger, library, token), 1);
  } finally {
    lock.releaseLock();
  }
  sendOutbox_();
  return { ok: true };
}

function confirm_(token) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const subs = subscribers_();
    const s = subs.filter(x => x.token === token)[0];
    if (!token || !s) return { ok: false, message: 'This link has expired. Please sign up again.' };
    if (s.status === 'unsubscribed') return { ok: false, message: 'This address was unsubscribed. Please sign up again.' };
    const sh = sheet_('Subscribers');
    if (s.status === 'pending') {
      sh.getRange(s.row, 7, 1, 2).setValues([['confirmed', new Date()]]);
      // an earlier subscription of the same address gives way to the new choice of alerts
      subs.filter(x => x.email === s.email && x.row !== s.row && x.status === 'confirmed')
        .forEach(x => sh.getRange(x.row, 7).setValue('replaced'));
      log_('confirmed', s.email);
    }
    return { ok: true, message: 'Thank you. Your email alerts are confirmed.', ledger: s.ledger, library: s.library };
  } finally {
    lock.releaseLock();
  }
}

function unsubscribe_(token) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const subs = subscribers_();
    const s = subs.filter(x => x.token === token)[0];
    if (!token || !s) return { ok: false, message: 'This link is not valid. Please write to me and I will remove your address.' };
    const sh = sheet_('Subscribers');
    subs.filter(x => x.email === s.email && x.status !== 'unsubscribed')
      .forEach(x => sh.getRange(x.row, 7).setValue('unsubscribed'));
    // emails still waiting for this address are cancelled
    const out = sheet_('Outbox'), rows = out.getDataRange().getValues();
    for (let r = 1; r < rows.length; r++) {
      if (rows[r][1] === s.email && rows[r][5] === 'queued') out.getRange(r + 1, 6).setValue('cancelled');
    }
    log_('unsubscribed', s.email);
    return { ok: true, message: 'You are unsubscribed and will receive no further alerts.' };
  } finally {
    lock.releaseLock();
  }
}

/* ---- the regular check --------------------------------------------------- */

/** Runs every few hours (see setup): finds new articles and papers, queues the
 *  alerts and sends what the day's quota allows. */
function checkForNews() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) return;
  try {
    const items = fetchItems_();
    const seen = seenIds_();
    const fresh = items.filter(i => !i.keys.some(k => seen.has(k)));
    if (fresh.length) {
      markSeen_(fresh);
      if (!seen.size) {
        log_('baseline', fresh.length + ' items recorded; no email sent (run setup first next time)');
      } else if (fresh.length > 0.3 * items.length) {
        // a broken file or a change of format, not real news: nothing is sent
        log_('skipped', fresh.length + ' new items out of ' + items.length + ' look like a format change; no email sent');
      } else {
        queueAlerts_(fresh);
      }
    }
  } catch (err) {
    log_('error', 'checkForNews: ' + (err && err.stack || err));
  } finally {
    lock.releaseLock();
  }
  sendOutbox_();
}

function queueAlerts_(fresh) {
  const articles = fresh.filter(i => i.list === 'ledger');
  const papers = fresh.filter(i => i.list === 'library');
  const done = {};
  let n = 0;
  subscribers_().filter(s => s.status === 'confirmed').forEach(s => {
    if (done[s.email]) return;
    done[s.email] = true;
    if (s.ledger) articles.forEach(a => { queue_(s.email, 'Ledger Lines: ' + a.title, articleEmail_(a, s), 2); n++; });
    if (s.library && papers.length) {
      queue_(s.email, 'DeFi Library: ' + papers.length + (papers.length === 1 ? ' new paper' : ' new papers'), libraryEmail_(papers, s), 3);
      n++;
    }
  });
  log_('news', articles.length + ' new articles and ' + papers.length + ' new papers; ' + n + ' emails queued');
}

/** Reads the three lists the website is built from. */
function fetchItems_() {
  const get = path => {
    const r = UrlFetchApp.fetch(SITE + path + '?check=' + Date.now(), { muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) throw new Error(path + ': HTTP ' + r.getResponseCode());
    return r.getContentText('UTF-8');
  };
  const json = (text, name, open, close) => {
    const a = text.indexOf(open, text.indexOf(name));
    return JSON.parse(text.slice(a, text.lastIndexOf(close) + 1));
  };
  const items = [];
  json(get('blog/posts.js'), 'window.POSTS', '[', ']').forEach(p => items.push({
    list: 'ledger', keys: ['article:' + p.url], title: p.title, date: p.date, summary: p.summary || '',
    url: /^https?:/.test(p.url) ? p.url : SITE + 'blog/' + p.url,
  }));
  const pub = json(get('library/papers.js'), 'window.LIBRARY', '{', '}');
  const journal = {};
  pub.journals.forEach(j => { journal[j.code] = j.name; });
  pub.papers.forEach(p => items.push({
    list: 'library', kind: 'Published', keys: ['paper:' + p.doi.toLowerCase()], title: p.t, authors: p.a,
    where: (journal[p.j] || p.j) + ', ' + p.y, url: 'https://doi.org/' + p.doi,
  }));
  const wp = json(get('library/working.js'), 'window.LIBRARY_WP', '{', '}');
  wp.papers.forEach(p => {
    const code = p.s[0], doi = p.l[code];
    items.push({
      list: 'library', kind: 'Working paper', keys: Object.keys(p.l).map(c => 'paper:' + p.l[c].toLowerCase()), title: p.t, authors: p.a,
      where: (code === 'NBER' ? 'NBER Working Paper' : 'SSRN') + ', ' + p.y, url: 'https://doi.org/' + doi,
    });
  });
  return items;
}

/* ---- emails -------------------------------------------------------------- */

function confirmEmail_(name, ledger, library, token) {
  const link = SITE + 'alerts/?confirm=' + encodeURIComponent(token);
  const lists = [];
  if (ledger) lists.push('new articles on Ledger Lines, my blog');
  if (library) lists.push('new papers in the DeFi Library');
  const text = 'Hello ' + name + ',\n\nPlease confirm that you would like email alerts for ' + lists.join(' and ') + '.\n\n' +
    'Confirm: ' + link + '\n\nIf you did not sign up, please ignore this email. You will receive nothing further.\n\n' + SENDER_NAME + '\n' + SITE;
  const html = wrap_('<p>Hello ' + esc_(name) + ',</p><p>Please confirm that you would like email alerts for ' + esc_(lists.join(' and ')) + '.</p>' +
    button_(link, 'Confirm my alerts') +
    '<p style="color:#666">If you did not sign up, please ignore this email. You will receive nothing further.</p>', '');
  return { html: html, text: text };
}

function articleEmail_(a, s) {
  const date = Utilities.formatDate(new Date(a.date + 'T12:00:00Z'), 'UTC', 'd MMMM yyyy');
  const text = 'A new article is out on Ledger Lines.\n\n' + a.title + '\n' + date + '\n\n' + a.summary + '\n\nRead it: ' + a.url + '\n\n' + footerText_(s);
  const html = wrap_('<p style="color:#666;font-size:13px;letter-spacing:.08em;text-transform:uppercase">Ledger Lines · ' + esc_(date) + '</p>' +
    '<h1 style="font-family:Georgia,serif;font-weight:normal;font-size:26px;line-height:1.2;margin:8px 0 14px">' + esc_(a.title) + '</h1>' +
    '<p>' + esc_(a.summary) + '</p>' + button_(a.url, 'Read the article'), footer_(s));
  return { html: html, text: text };
}

function libraryEmail_(papers, s) {
  const shown = papers.slice(0, MAX_PAPERS_IN_EMAIL), more = papers.length - shown.length;
  const who = a => a.length > 3 ? a.slice(0, 3).join(', ') + ' and others' : a.join(', ');
  const groups = ['Published', 'Working paper'];
  let text = 'New papers in the DeFi Library:\n', html = '';
  groups.forEach(g => {
    const list = shown.filter(p => p.kind === g);
    if (!list.length) return;
    const head = g === 'Published' ? 'Published papers' : 'Working papers';
    text += '\n' + head.toUpperCase() + '\n';
    html += '<h2 style="font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#666;margin:22px 0 8px">' + head + '</h2>';
    list.forEach(p => {
      text += '\n' + p.title + '\n' + who(p.authors) + '. ' + p.where + '\n' + p.url + '\n';
      html += '<p style="margin:0 0 12px"><a href="' + esc_(p.url) + '" style="color:#1a4fa3;text-decoration:none;font-weight:bold">' + esc_(p.title) + '</a><br>' +
        '<span style="color:#555">' + esc_(who(p.authors)) + '. ' + esc_(p.where) + '</span></p>';
    });
  });
  if (more > 0) {
    text += '\nAnd ' + more + ' more in the library.\n';
    html += '<p>And ' + more + ' more in the library.</p>';
  }
  text += '\nThe library: ' + SITE + 'library/\n\n' + footerText_(s);
  html = wrap_('<p>' + papers.length + (papers.length === 1 ? ' new paper has' : ' new papers have') + ' entered the DeFi Library.</p>' + html +
    button_(SITE + 'library/', 'Open the library'), footer_(s));
  return { html: html, text: text };
}

function footer_(s) {
  return 'You receive this email because you signed up for alerts at ' + esc_(SITE) + '. ' +
    '<a href="' + esc_(SITE + 'alerts/?unsubscribe=' + encodeURIComponent(s.token)) + '" style="color:#666">Unsubscribe</a>.';
}

function footerText_(s) {
  return 'You receive this email because you signed up for alerts at ' + SITE + '.\nUnsubscribe: ' + SITE + 'alerts/?unsubscribe=' + encodeURIComponent(s.token);
}

function wrap_(body, foot) {
  return '<div style="max-width:560px;margin:0 auto;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.55;color:#222">' + body +
    '<p style="margin-top:28px">' + esc_(SENDER_NAME) + '<br><a href="' + esc_(SITE) + '" style="color:#666">' + esc_(SITE.replace(/^https?:\/\//, '').replace(/\/$/, '')) + '</a></p>' +
    (foot ? '<p style="margin-top:24px;padding-top:12px;border-top:1px solid #ddd;color:#888;font-size:12px">' + foot + '</p>' : '') + '</div>';
}

function button_(href, label) {
  return '<p style="margin:22px 0"><a href="' + esc_(href) + '" style="display:inline-block;padding:11px 20px;border-radius:999px;background:#222;color:#fff;text-decoration:none">' + esc_(label) + '</a></p>';
}

/* ---- the Outbox ---------------------------------------------------------- */

function queue_(email, subject, body, priority) {
  sheet_('Outbox').appendRow([new Date(), email, subject, body.html, body.text, 'queued', '', priority]);
}

/** Sends queued emails, confirmations first, while the day's quota lasts. */
function sendOutbox_() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) return;
  try {
    const sh = sheet_('Outbox'), rows = sh.getDataRange().getValues();
    let left = MailApp.getRemainingDailyQuota();
    const queued = [];
    for (let r = 1; r < rows.length; r++) if (rows[r][5] === 'queued') queued.push(r);
    queued.sort((a, b) => rows[a][7] - rows[b][7] || rows[a][0] - rows[b][0]);
    queued.forEach(r => {
      const reserve = rows[r][7] > 1 ? KEEP_FOR_CONFIRMATIONS : 0;
      if (left <= reserve) return;
      try {
        MailApp.sendEmail({ to: rows[r][1], subject: rows[r][2], htmlBody: rows[r][3], body: rows[r][4], name: SENDER_NAME });
        sh.getRange(r + 1, 6, 1, 2).setValues([['sent', new Date()]]);
        left--;
      } catch (err) {
        sh.getRange(r + 1, 6, 1, 2).setValues([['error: ' + String(err).slice(0, 200), new Date()]]);
      }
    });
  } finally {
    lock.releaseLock();
  }
}

/* ---- the sheets ---------------------------------------------------------- */

function sheet_(name) {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(SHEETS[name]);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, SHEETS[name].length).setFontWeight('bold');
  }
  return sh;
}

function subscribers_() {
  const rows = sheet_('Subscribers').getDataRange().getValues();
  const out = [];
  for (let r = 1; r < rows.length; r++) {
    const v = rows[r];
    out.push({
      row: r + 1, signedUp: new Date(v[0]).getTime(), name: String(v[1]), email: String(v[2]).toLowerCase(), institution: String(v[3]),
      ledger: v[4] === 'yes', library: v[5] === 'yes', status: String(v[6]), token: String(v[8]),
    });
  }
  return out;
}

function seenIds_() {
  const rows = sheet_('Seen').getDataRange().getValues();
  const set = new Set();
  for (let r = 1; r < rows.length; r++) set.add(String(rows[r][2]));
  return set;
}

function markSeen_(items) {
  const now = new Date(), rows = [];
  items.forEach(i => i.keys.forEach(k => rows.push([now, i.list, k, String(i.title).slice(0, 300)])));
  if (!rows.length) return;
  const sh = sheet_('Seen');
  sh.getRange(sh.getLastRow() + 1, 1, rows.length, 4).setValues(rows);
}

function log_(event, detail) {
  sheet_('Log').appendRow([new Date(), event, String(detail).slice(0, 2000)]);
}

/* ---- small helpers ------------------------------------------------------- */

/** Trims a value and keeps the sheet from reading it as a formula. */
function clean_(v, max) {
  let s = String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

function yesNo_(b) { return b ? 'yes' : 'no'; }

function esc_(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
