// Saves an audit request to Firestore through its REST API (no SDK needed).
(function () {
  var form = document.getElementById('lead-form');
  if (!form) return;
  var msg = document.getElementById('lead-msg');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var d = new FormData(form);
    if (d.get('company_site')) return; // honeypot
    var btn = form.querySelector('button');
    btn.disabled = true; btn.textContent = 'Sending…';
    var f = function (k) { return { stringValue: String(d.get(k) || '').slice(0, 1500) }; };
    var body = { fields: { name: f('name'), business: f('business'), email: f('email'), phone: f('phone'),
      process: f('process'), notes: f('notes'), page: { stringValue: location.pathname },
      createdAt: { timestampValue: new Date().toISOString() } } };
    fetch('https://firestore.googleapis.com/v1/projects/' + form.dataset.project + '/databases/(default)/documents/leads', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      form.reset(); form.style.display = 'none';
      msg.textContent = 'Got it. We will be in touch within one business day to set up your audit.';
    }).catch(function () {
      btn.disabled = false; btn.textContent = 'Request my free audit';
      msg.textContent = 'Something went wrong sending that. Please try again in a minute.';
    });
  });
})();
