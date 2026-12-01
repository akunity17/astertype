/* Astertype - Contact page only. */

  // Contact form → Web3Forms (https://api.web3forms.com/submit)
  (function () {
    var form = document.getElementById('contact-form');
    if (!form) return;

    var ENDPOINT = 'https://api.web3forms.com/submit';

    // Texts come from data-* attributes on the <form>, so each language sets its own (English defaults)
    var t = form.dataset;
    var TXT = {
      send:    t.send    || 'Send',
      sending: t.sending || 'Sending…',
      sent:    t.sent    || 'Message sent',
      error:   t.error   || 'Something went wrong. Please try again or email <a href="mailto:astertypestudio@gmail.com">astertypestudio@gmail.com</a>.',
      noKey:   t.noKey   || 'The form is not configured yet (missing Web3Forms access key).'
    };
    var FALLBACK = TXT.error;

    var btn = form.querySelector('.send');
    var label = btn.querySelector('.send__label');
    var statusEl = form.querySelector('.csend__status');
    var area = form.querySelector('.cfield__input--area');

    function setState(state) {                      // idle | sending | sent
      btn.classList.toggle('is-sent', state === 'sent');
      btn.disabled = state === 'sending';
      label.textContent = state === 'sending' ? TXT.sending : state === 'sent' ? TXT.sent : TXT.send;
    }
    function showError(html) { statusEl.innerHTML = html; }
    function clearError() { statusEl.innerHTML = ''; }

    // textarea grows with the text
    function autosize() {
      area.style.height = 'auto';
      var border = area.offsetHeight - area.clientHeight;
      area.style.height = Math.max(area.scrollHeight + border, parseFloat(getComputedStyle(area).minHeight) || 0) + 'px';
    }
    area.addEventListener('input', autosize);
    window.addEventListener('resize', autosize);

    // radio groups: only one option per category, click the selected one again to clear it
    var radios = form.querySelectorAll('.choice__input');
    function sync(input) {
      form.querySelectorAll('input[name="' + input.name + '"]').forEach(function (r) { r.dataset.was = 'false'; });
      input.dataset.was = 'true';
    }
    radios.forEach(function (input) {
      input.addEventListener('click', function () {
        if (input.dataset.was === 'true') { input.checked = false; input.dataset.was = 'false'; }
        else { sync(input); }
      });
      input.addEventListener('change', function () { if (input.checked) sync(input); });
    });
    form.addEventListener('reset', function () { radios.forEach(function (r) { r.dataset.was = 'false'; }); });

    // editing after a successful send → the button goes back to "Send"
    form.addEventListener('input', function () { if (btn.classList.contains('is-sent')) setState('idle'); });
    form.addEventListener('change', function () { if (btn.classList.contains('is-sent')) setState('idle'); });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      clearError();

      if (!form.checkValidity()) { form.reportValidity(); return; }

      var data = {};
      new FormData(form).forEach(function (value, key) { data[key] = value; });

      if (!data.access_key || /YOUR_ACCESS_KEY/.test(data.access_key)) {
        showError(TXT.noKey);
        return;
      }

      setState('sending');
      fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(data)
      })
        .then(function (res) {
          return res.json().then(function (json) { return { ok: res.ok && json.success !== false, json: json }; });
        })
        .then(function (r) {
          if (r.ok) { form.reset(); autosize(); setState('sent'); }
          else { setState('idle'); showError(FALLBACK); }
        })
        .catch(function () { setState('idle'); showError(FALLBACK); });
    });
  })();
