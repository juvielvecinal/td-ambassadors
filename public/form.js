// TD Ambassadors audition form.
// Checks every answer in the browser, then sends the form to Google Forms
// through a hidden iframe. Nothing is stored on this website; a draft is
// kept in this browser only, and cleared after a successful submit.
(function () {
  'use strict';

  var form = document.getElementById('audition-form');
  if (!form) return;

  var $ = function (id) { return document.getElementById(id); };
  var sink = $('gform-sink');
  var done = $('apply-done');
  var btn = $('submit-btn');
  var btnLabel = $('submit-label');
  var summary = $('error-summary');
  var DRAFT_KEY = 'td-ambassadors-draft-v1';
  var sent = false;
  var tried = false;
  var timer = null;

  // Turn off the browser's own pop-up messages; we show our own.
  form.setAttribute('novalidate', '');

  var PLATFORM_HOSTS = {
    Facebook: ['facebook.com', 'fb.com', 'fb.watch', 'm.facebook.com'],
    TikTok: ['tiktok.com', 'vt.tiktok.com', 'vm.tiktok.com'],
    Instagram: ['instagram.com', 'instagr.am'],
    LinkedIn: ['linkedin.com', 'lnkd.in'],
    YouTube: ['youtube.com', 'youtu.be', 'm.youtube.com']
  };
  var EMAIL_TYPOS = {
    'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gmal.com': 'gmail.com',
    'gamil.com': 'gmail.com', 'gmail.co': 'gmail.com', 'gmail.con': 'gmail.com',
    'yaho.com': 'yahoo.com', 'yahoo.con': 'yahoo.com', 'hotmial.com': 'hotmail.com',
    'outlok.com': 'outlook.com', 'outlook.con': 'outlook.com'
  };

  function val(id) { return ($(id).value || '').trim(); }
  function checked(name) { return form.querySelector('input[name="' + name + '"]:checked'); }

  function hostOf(url) {
    try {
      var h = new URL(url).hostname.toLowerCase();
      return h.replace(/^www\./, '');
    } catch (e) { return ''; }
  }
  function hostMatches(host, list) {
    for (var i = 0; i < list.length; i++) {
      if (host === list[i] || host.slice(-(list[i].length + 1)) === '.' + list[i]) return true;
    }
    return false;
  }
  function platformOfHost(host) {
    for (var p in PLATFORM_HOSTS) if (hostMatches(host, PLATFORM_HOSTS[p])) return p;
    return '';
  }
  // Adds https:// when someone pastes "tiktok.com/@me".
  function fixUrl(id) {
    var el = $(id), v = el.value.trim();
    if (v && !/^https?:\/\//i.test(v) && /^[\w-]+(\.[\w-]+)+/.test(v)) el.value = 'https://' + v;
  }
  function isUrl(v) {
    if (!/^https?:\/\//i.test(v)) return false;
    var h = hostOf(v);
    return h.indexOf('.') > 0;
  }
  // Accepts 09171234567, 0917 123 4567, +63 917 123 4567, 639171234567.
  function normalizePhone(v) {
    var d = v.replace(/[\s\-().]/g, '');
    if (/^\+?63\d{10}$/.test(d)) d = '0' + d.replace(/^\+?63/, '');
    return d;
  }

  // Each rule returns an error message, or '' when the answer is fine.
  var rules = {
    'f-name': function () {
      var v = val('f-name');
      if (!v) return 'Please enter your full name.';
      if (v.length < 4 || v.split(/\s+/).length < 2) return 'Please enter your first and last name.';
      if (/[0-9@<>{}]/.test(v)) return 'Your name should only have letters.';
      return '';
    },
    'f-email': function () {
      var v = val('f-email').toLowerCase();
      if (!v) return 'Please enter your email address.';
      if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v)) return 'That email doesn’t look right. Example: juan@gmail.com';
      var dom = v.split('@')[1];
      if (EMAIL_TYPOS[dom]) return 'Did you mean ' + v.split('@')[0] + '@' + EMAIL_TYPOS[dom] + '?';
      return '';
    },
    'f-phone': function () {
      var v = val('f-phone');
      if (!v) return 'Please enter your mobile number.';
      if (!/^09\d{9}$/.test(normalizePhone(v))) return 'Use a Philippine mobile number, like 0917 123 4567.';
      return '';
    },
    'f-topic': function () {
      var v = val('f-topic');
      if (!v) return 'Tell us what you’re studying.';
      if (v.length < 2) return 'Please add a bit more detail.';
      return '';
    },
    'platform': function () {
      if (!checked('entry.534403887')) return 'Choose where you posted your audition.';
      return '';
    },
    'f-plat-other': function () {
      if (!$('plat-other').checked) return '';
      return val('f-plat-other') ? '' : 'Tell us which platform you used.';
    },
    'f-video': function () {
      var v = val('f-video');
      if (!v) return 'Please paste the link to your audition video.';
      if (!isUrl(v)) return 'Paste the full link, starting with https://';
      var chosen = checked('entry.534403887');
      var linkPlatform = platformOfHost(hostOf(v));
      if (chosen && PLATFORM_HOSTS[chosen.value] && linkPlatform && linkPlatform !== chosen.value) {
        return 'This looks like a ' + linkPlatform + ' link, but you picked ' + chosen.value + '.';
      }
      return '';
    },
    'f-profile': function () {
      var v = val('f-profile');
      if (!v) return 'Please paste the link to your profile.';
      if (!isUrl(v)) return 'Paste the full link, starting with https://';
      if (v.replace(/\/+$/, '') === val('f-video').replace(/\/+$/, '')) return 'This is the same as your video link. Paste your profile link here.';
      return '';
    },
    'age': function () {
      return checked('entry.401487554') ? '' : 'Choose your age group.';
    },
    'rules': function () {
      var all = form.querySelectorAll('input[name="entry.1428639338"]');
      var n = 0;
      for (var i = 0; i < all.length; i++) if (all[i].checked) n++;
      return n === all.length ? '' : 'Please check all ' + all.length + ' rules (' + n + ' of ' + all.length + ' checked).';
    }
  };
  var LABELS = {
    'f-name': 'Full name', 'f-email': 'Email address', 'f-phone': 'Mobile number',
    'f-topic': 'What you’re studying', 'platform': 'Platform', 'f-plat-other': 'Which platform',
    'f-video': 'Video link', 'f-profile': 'Profile link', 'age': 'Age', 'rules': 'Audition rules'
  };
  var ORDER = ['f-name', 'f-email', 'f-phone', 'f-topic', 'platform', 'f-plat-other', 'f-video', 'f-profile', 'age', 'rules'];

  function fieldBox(key) { return form.querySelector('[data-field="' + key + '"]'); }
  function errEl(key) { return $(key + '-err') || $(key.replace('f-', '') + '-err'); }
  function focusTarget(key) {
    var el = $(key);
    if (el && el.tagName === 'INPUT') return el;
    var box = fieldBox(key);
    return box ? box.querySelector('input') : null;
  }

  function show(key, msg) {
    var box = fieldBox(key), e = errEl(key);
    if (!box) return;
    box.classList.toggle('invalid', !!msg);
    var input = $(key);
    if (input && input.tagName === 'INPUT') {
      input.setAttribute('aria-invalid', msg ? 'true' : 'false');
      box.classList.toggle('valid', !msg && !!input.value.trim());
    }
    if (e) e.textContent = msg || '';
  }
  function check(key) { var m = rules[key](); show(key, m); return m; }

  function validateAll() {
    var errors = [];
    ORDER.forEach(function (k) { var m = check(k); if (m) errors.push({ key: k, msg: m }); });
    return errors;
  }

  function showSummary(errors) {
    var list = $('error-list');
    list.textContent = '';
    errors.forEach(function (er) {
      var li = document.createElement('li');
      var a = document.createElement('a');
      a.href = '#';
      a.textContent = (er.key ? LABELS[er.key] + ': ' : '') + er.msg;
      a.addEventListener('click', function (ev) {
        ev.preventDefault();
        var t = er.key ? focusTarget(er.key) : btn;
        if (t) { t.focus(); t.scrollIntoView({ block: 'center' }); }
      });
      li.appendChild(a);
      list.appendChild(li);
    });
    $('error-count').textContent = errors.length === 1 ? '1 thing' : errors.length + ' things';
    summary.hidden = false;
    summary.focus();
    summary.scrollIntoView({ block: 'center' });
  }

  // Progress bar and step checkmarks.
  var PROGRESS = ['f-name', 'f-email', 'f-phone', 'f-topic', 'platform', 'f-video', 'f-profile', 'age', 'rules'];
  function updateProgress() {
    var n = 0;
    PROGRESS.forEach(function (k) { if (!rules[k]()) n++; });
    var pct = Math.round((n / PROGRESS.length) * 100);
    $('progress-label').textContent = n + ' of ' + PROGRESS.length + ' answered';
    $('progress-pct').textContent = pct + '%';
    $('progress-bar').style.width = pct + '%';
    var steps = form.querySelectorAll('.step');
    var groups = [['f-name', 'f-email', 'f-phone', 'f-topic'], ['platform', 'f-plat-other', 'f-video', 'f-profile'], ['age', 'rules']];
    groups.forEach(function (g, i) {
      var ok = g.every(function (k) { return !rules[k](); });
      if (steps[i]) steps[i].classList.toggle('complete', ok);
    });
  }

  // Draft saving, in this browser only.
  function saveDraft() {
    if (sent) return;
    try {
      var data = {};
      form.querySelectorAll('input').forEach(function (el) {
        if (!el.id && el.type !== 'radio' && el.type !== 'checkbox') return;
        if (el.type === 'radio' || el.type === 'checkbox') { if (el.checked) (data[el.name] = data[el.name] || []).push(el.value); }
        else if (el.id !== 'f-website') data[el.id] = el.value;
      });
      localStorage.setItem(DRAFT_KEY, JSON.stringify(data));
    } catch (e) { /* storage blocked: ignore */ }
  }
  function loadDraft() {
    try {
      var data = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null');
      if (!data) return;
      form.querySelectorAll('input').forEach(function (el) {
        if (el.type === 'radio' || el.type === 'checkbox') el.checked = (data[el.name] || []).indexOf(el.value) >= 0;
        else if (el.id && data[el.id] != null) el.value = data[el.id];
      });
    } catch (e) { /* ignore */ }
  }
  function clearDraft() { try { localStorage.removeItem(DRAFT_KEY); } catch (e) { /* ignore */ } }

  function syncOther() {
    var on = $('plat-other').checked;
    $('plat-other-wrap').hidden = !on;
    $('f-plat-other').required = on;
    if (!on) { $('f-plat-other').value = ''; show('f-plat-other', ''); }
  }

  // Live feedback: check a field when you leave it, then on every change once it has an error.
  ['f-name', 'f-email', 'f-phone', 'f-topic', 'f-plat-other', 'f-video', 'f-profile'].forEach(function (id) {
    var el = $(id);
    el.addEventListener('blur', function () {
      if (id === 'f-video' || id === 'f-profile') fixUrl(id);
      if (id === 'f-phone' && !rules['f-phone']()) {
        var d = normalizePhone(el.value);
        el.value = d.slice(0, 4) + ' ' + d.slice(4, 7) + ' ' + d.slice(7);
      }
      if (el.value.trim() || tried) check(id);
      if (id === 'f-video' && val('f-profile')) check('f-profile');
    });
    el.addEventListener('input', function () {
      if (fieldBox(id).classList.contains('invalid')) check(id);
    });
  });

  form.addEventListener('change', function (e) {
    if (e.target.name === 'entry.534403887') {
      syncOther(); check('platform');
      if (val('f-video')) check('f-video');
    }
    if (e.target.name === 'entry.401487554') check('age');
    if (e.target.name === 'entry.1428639338' && (tried || fieldBox('rules').classList.contains('invalid'))) check('rules');
  });
  // Hide the error box once everything in it has been fixed.
  function refreshSummary() {
    if (summary.hidden) return;
    var left = ORDER.filter(function (k) { return rules[k](); }).length;
    if (!left) summary.hidden = true;
    else $('error-count').textContent = left === 1 ? '1 thing' : left + ' things';
  }
  form.addEventListener('input', function () { updateProgress(); saveDraft(); refreshSummary(); });
  form.addEventListener('change', function () { updateProgress(); saveDraft(); refreshSummary(); });

  $('check-all').addEventListener('click', function () {
    form.querySelectorAll('input[name="entry.1428639338"]').forEach(function (b) { b.checked = true; });
    check('rules'); updateProgress(); saveDraft(); refreshSummary();
  });

  $('clear-form').addEventListener('click', function () {
    if (!window.confirm || window.confirm('Clear all your answers?')) {
      form.reset(); clearDraft(); syncOther(); summary.hidden = true; tried = false;
      ORDER.forEach(function (k) { show(k, ''); var b = fieldBox(k); if (b) b.classList.remove('valid'); });
      updateProgress();
    }
  });

  function setSending(on) {
    btn.disabled = on;
    btn.classList.toggle('sending', on);
    btnLabel.textContent = on ? 'Sending…' : 'Submit audition';
  }

  form.addEventListener('submit', function (e) {
    if (sent) { e.preventDefault(); return; }
    tried = true;
    ['f-video', 'f-profile'].forEach(fixUrl);

    // Bots fill the hidden field; people never see it.
    if ($('f-website').value) { e.preventDefault(); return; }

    var errors = validateAll();
    if (errors.length) { e.preventDefault(); showSummary(errors); return; }
    if (navigator.onLine === false) {
      e.preventDefault();
      showSummary([{ key: null, msg: 'You seem to be offline. Check your connection, then submit again.' }]);
      return;
    }

    summary.hidden = true;
    // Send the phone number in one clean format.
    $('f-phone').value = normalizePhone($('f-phone').value);
    sent = true;
    setSending(true);
    // If Google doesn't answer in 15 seconds, let them try again or use the backup form.
    timer = setTimeout(function () {
      if (!done.hidden) return;
      sent = false;
      setSending(false);
      showSummary([{ key: null, msg: 'We couldn’t confirm your submission. Please try again, or use the Google Form link below.' }]);
    }, 15000);
  });

  function finish() {
    if (!sent || !done.hidden) return;
    clearTimeout(timer);
    var first = val('f-name').split(/\s+/)[0];
    $('done-name').textContent = first ? ', ' + first : '';
    clearDraft();
    form.hidden = true;
    var aside = document.querySelector('.checklist');
    if (aside) aside.hidden = true;
    done.hidden = false;
    done.focus();
    done.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  sink.addEventListener('load', function () { if (sent) finish(); });

  loadDraft();
  syncOther();
  updateProgress();
})();
