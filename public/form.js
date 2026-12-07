// Sends the audition form to Google Forms through a hidden iframe,
// then shows a thank-you message. No data is stored on this site.
(function () {
  var form = document.getElementById('audition-form');
  if (!form) return;
  var sink = document.getElementById('gform-sink');
  var done = document.getElementById('apply-done');
  var btn = document.getElementById('submit-btn');
  var err = document.getElementById('form-error');
  var otherRadio = document.getElementById('plat-other');
  var otherWrap = document.getElementById('plat-other-wrap');
  var otherInput = document.getElementById('f-plat-other');
  var sent = false;

  form.addEventListener('change', function () {
    var isOther = otherRadio.checked;
    otherWrap.hidden = !isOther;
    otherInput.required = isOther;
  });

  form.addEventListener('submit', function (e) {
    if (sent) { e.preventDefault(); return; }
    err.hidden = true;
    var boxes = form.querySelectorAll('input[name="entry.1428639338"]');
    for (var i = 0; i < boxes.length; i++) {
      if (!boxes[i].checked) {
        e.preventDefault();
        err.textContent = 'Please check all six audition rules before submitting.';
        err.hidden = false;
        boxes[i].focus();
        return;
      }
    }
    sent = true;
    btn.disabled = true;
    btn.textContent = 'Sending…';
    // the form posts to Google Forms inside the hidden iframe
  });

  function finish() {
    if (!sent || !done.hidden) return;
    var first = (document.getElementById('f-name').value || '').trim().split(/\s+/)[0];
    document.getElementById('done-name').textContent = first ? ', ' + first : '';
    form.hidden = true;
    done.hidden = false;
    done.focus();
    done.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  sink.addEventListener('load', function () { if (sent) finish(); });
})();
