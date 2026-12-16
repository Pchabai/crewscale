// Home page motion graphic: a day's worth of calls, texts and emails pile up faster and faster,
// get pulled through the AI core, and come out as a short, ordered list. Loops while on screen.
(function () {
  var stage = document.getElementById('flow');
  if (!stage) return;
  var chaos = stage.querySelector('.flow-chaos'), core = stage.querySelector('.flow-core'),
      rows = stage.querySelectorAll('.flow-tidy li'), tidy = stage.querySelector('.flow-tidy'),
      badge = stage.querySelector('.flow-badge b');
  var ICON = {
    call: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
    text: '<path d="M4 5h16v11H9l-5 4z"/>',
    mail: '<rect x="3" y="5" width="18" height="14"/><path d="M3 7l9 6 9-6"/>',
    bill: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.9 6.6 19.8l1.1-6.1L3.2 9.4l6.1-.8z"/>'
  };
  var ITEMS = [
    ['call', 'Missed call', '(704) 555-0142'], ['text', 'Text', 'Can you come Thursday?'],
    ['mail', 'Email', 'Quote request, 12 units'], ['call', 'Voicemail', '0:42, new customer'],
    ['bill', 'Invoice #1042', 'Overdue 45 days'], ['text', 'Text', 'Are you still coming today?'],
    ['mail', 'Email', 'Re: Re: estimate??'], ['call', 'Missed call', '(980) 555-0117'],
    ['star', 'New review', 'Nobody called me back'], ['text', 'Text', 'Need to reschedule'],
    ['mail', 'Email', 'Can you send a W-9?'], ['call', 'Missed call', 'Unknown number'],
    ['text', 'Text', 'How much for gutters?'], ['bill', 'Invoice #1038', 'Overdue 31 days'],
    ['mail', 'Email', 'Property manager: 3 buildings'], ['call', 'Voicemail', '1:15, callback please'],
    ['text', 'Text', 'Gate code changed'], ['call', 'Missed call', '(704) 555-0188'],
    ['mail', 'Email', 'Following up again'], ['text', 'Text', 'Hello??'],
    ['call', 'Missed call', '(803) 555-0161'], ['mail', 'Email', 'Is tomorrow still on?']
  ];
  var timers = [], running = false, visible = false;
  var later = function (fn, ms) { timers.push(setTimeout(fn, ms)); };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function card(i, n) {
    var it = ITEMS[i % ITEMS.length], el = document.createElement('div');
    el.className = 'flow-card';
    el.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
      ICON[it[0]] + '</svg><div><strong>' + it[1] + '</strong><span>' + it[2] + '</span></div>';
    var w = chaos.clientWidth, h = chaos.clientHeight, cw = Math.min(236, w - 8);
    // spread on a loose grid so the pile covers the area, then jitter
    var cols = w > 420 ? 2 : 1, col = i % cols, lanes = Math.max(3, Math.floor(h / 62));
    var x = cols === 1 ? Math.random() * Math.max(0, w - cw) : col * (w - cw) + (col ? -1 : 1) * Math.random() * (w - cw) * 0.35;
    var y = ((i * 5) % lanes) / lanes * (h - 64) + Math.random() * 18;
    el.style.width = cw + 'px'; el.style.left = Math.max(0, x) + 'px'; el.style.top = y + 'px';
    el.style.setProperty('--r', (Math.random() * 10 - 5).toFixed(1) + 'deg');
    el.style.zIndex = 10 + i;
    if (i > n * 0.55) el.classList.add('frantic');
    chaos.appendChild(el);
    return el;
  }

  function cycle() {
    timers.forEach(clearTimeout); timers = [];
    chaos.innerHTML = ''; tidy.classList.remove('on'); core.classList.remove('busy');
    rows.forEach(function (r) { r.classList.remove('on'); });
    stage.classList.remove('calm');
    var n = ITEMS.length, t = 300, gap = 820, cards = [];
    for (var i = 0; i < n; i++) {
      (function (i, at) {
        later(function () { cards.push(card(i, n)); badge.textContent = i + 1; }, at);
      })(i, t);
      t += gap; gap = Math.max(95, gap * 0.8);   // faster and faster
    }
    var pull = t + 700;
    later(function () {
      core.classList.add('busy');
      var c = core.getBoundingClientRect();
      cards.forEach(function (el, k) {
        later(function () {
          var r = el.getBoundingClientRect();
          el.classList.remove('frantic'); el.classList.add('pull');
          el.style.transform = 'translate(' + (c.left + c.width / 2 - r.left - r.width / 2) + 'px,' +
            (c.top + c.height / 2 - r.top - r.height / 2) + 'px) scale(.12)';
          el.style.opacity = '0';
          badge.textContent = Math.max(0, cards.length - k - 1);
        }, k * 70);
      });
    }, pull);
    var out = pull + n * 70 + 500;
    later(function () { stage.classList.add('calm'); tidy.classList.add('on'); }, out);
    rows.forEach(function (r, k) { later(function () { r.classList.add('on'); }, out + 350 + k * 420); });
    later(function () { core.classList.remove('busy'); }, out + 350 + rows.length * 420);
    later(function () { if (visible) cycle(); else running = false; }, out + 350 + rows.length * 420 + 4200);
  }

  if (reduce) {   // no motion: show the end state
    stage.classList.add('calm'); tidy.classList.add('on'); badge.textContent = '0';
    rows.forEach(function (r) { r.classList.add('on'); });
    return;
  }
  new IntersectionObserver(function (es) {
    visible = es[0].isIntersecting;
    if (visible && !running) { running = true; cycle(); }
  }, { threshold: 0.3 }).observe(stage);
})();
