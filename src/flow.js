// Hero motion graphic, told in three acts inside one window:
//   1. notifications pile up on a phone, faster and faster (nothing else is visible yet)
//   2. the view slides down to reveal the AI machine, and the pile feeds through it
//   3. the view slides down again to reveal the results: what got handled, what the AI noticed
// The drawing has a fixed design size and is scaled as one piece, so it looks the same everywhere.
(function () {
  var fit = document.getElementById('flow');
  if (!fit) return;
  var stage = fit.querySelector('.flow-stage'), strip = fit.querySelector('.flow-strip'),
      unread = fit.querySelector('.flow-unread'), more = fit.querySelector('.flow-more'),
      machine = fit.querySelector('.flow-machine'), prog = fit.querySelector('.flow-prog'),
      bar = fit.querySelector('.flow-bar i'), outs = fit.querySelectorAll('.flow-out');

  function scale() { stage.style.setProperty('--s', (fit.clientWidth / 400).toFixed(4)); }
  scale();
  if (window.ResizeObserver) new ResizeObserver(scale).observe(fit); else window.addEventListener('resize', scale);

  var APP = {
    phone: ['#E5484D', '<path fill="currentColor" d="M6.6 3.5h3l1.6 4.2-2 1.3a9.5 9.5 0 0 0 5.8 5.8l1.3-2 4.2 1.6v3a2 2 0 0 1-2.2 2A15.5 15.5 0 0 1 4.6 5.7a2 2 0 0 1 2-2.2z"/>'],
    vm:    ['#E5484D', '<circle cx="7.5" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="16.5" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M7.5 15.2h9" stroke="currentColor" stroke-width="1.8"/>'],
    msg:   ['#34C759', '<path fill="currentColor" d="M12 4c-4.7 0-8.5 3.1-8.5 7 0 2.2 1.2 4.1 3.2 5.4L6 20l3.9-1.7c.7.1 1.4.2 2.1.2 4.7 0 8.5-3.1 8.5-7S16.7 4 12 4z"/>'],
    mail:  ['#1E88E5', '<rect x="3.5" y="6" width="17" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M4 7.5l8 5.5 8-5.5" fill="none" stroke="currentColor" stroke-width="1.8"/>'],
    bill:  ['#F59E0B', '<path d="M7 3.5h7l3.5 3.5v13.5H7z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M10 12.5h5M10 16h3.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'],
    star:  ['#6B7280', '<path fill="currentColor" d="M12 3.5l2.6 5.3 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.7 1-5.8-4.3-4.1 5.9-.8z"/>']
  };
  var ITEMS = [   // [app, app label, title, preview]
    ['phone', 'Phone', 'Missed Call', '(704) 555-0142'],
    ['msg', 'Messages', 'Mike R.', 'Can you come Thursday instead?'],
    ['mail', 'Mail', 'Quote request: 12 units', 'Hi, we manage a complex off Monroe Rd'],
    ['vm', 'Voicemail', '(980) 555-0117', 'New customer, please call back'],
    ['msg', 'Messages', 'Dana', 'Are you guys still coming today?'],
    ['bill', 'Invoices', 'Invoice #1042', 'Overdue 45 days'],
    ['mail', 'Mail', 'Re: Re: estimate??', 'Just checking in on this again'],
    ['phone', 'Phone', 'Missed Call (3)', '(704) 555-0188'],
    ['star', 'Reviews', 'New 2-star review', 'Nobody ever called me back'],
    ['msg', 'Messages', 'Crew chat', 'Gate code changed, who has it?'],
    ['mail', 'Mail', 'Property manager', 'Need 3 buildings quoted by Friday'],
    ['phone', 'Phone', 'Missed Call', 'Unknown caller'],
    ['msg', 'Messages', '(803) 555-0161', 'How much for gutters?'],
    ['mail', 'Mail', 'Is tomorrow still on?', 'Have not heard back from anyone']
  ];
  var SLOT = 68, SHOWN = 7, N = ITEMS.length;
  var timers = [], running = false, visible = false, pile = [];   // pile[0] is the newest card
  var later = function (fn, ms) { timers.push(setTimeout(fn, ms)); };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cam = function (y) { strip.style.transform = 'translateY(' + (-y) + 'px)'; };

  function layout(ms) {       // newest on top; once the window is full the oldest tuck under the bottom card
    pile.forEach(function (el, i) {
      var slot = Math.min(i, SHOWN - 1), tuck = Math.min(2, Math.max(0, i - (SHOWN - 1)));
      el.style.transitionDuration = ms + 'ms';
      el.style.zIndex = 100 - i;
      el.style.opacity = i - (SHOWN - 1) > 2 ? '0' : '1';
      el.style.transform = 'translateY(' + (slot * SLOT + tuck * 5) + 'px) scale(' + (1 - tuck * 0.03) + ')';
    });
    var extra = pile.length - SHOWN;
    more.textContent = extra > 0 ? '+ ' + extra + ' more waiting' : '';
    more.classList.toggle('on', extra > 0);
  }
  function add(item, ms) {
    var app = APP[item[0]], el = document.createElement('div');
    el.className = 'note';
    el.innerHTML = '<div class="app" style="background:' + app[0] + '"><svg viewBox="0 0 24 24">' + app[1] + '</svg></div>' +
      '<div class="body"><div class="meta"><span>' + item[1] + '</span><span>now</span></div><strong>' + item[2] +
      '</strong><span class="txt">' + item[3] + '</span></div>';
    el.style.transform = 'translateY(-' + SLOT + 'px)'; el.style.opacity = '0';
    strip.appendChild(el); void el.offsetWidth;
    pile.unshift(el); layout(ms);
    unread.textContent = pile.length + ' unread';
  }
  function feed(done) {       // the oldest card (bottom of the pile) drops into the machine
    var el = pile.pop(); if (!el) return;
    el.style.transitionDuration = '260ms'; el.style.zIndex = 200;
    el.style.transform = 'translateY(' + (552 - 26 + 4) + 'px) scale(.12)'; el.style.opacity = '0';
    later(function () { el.remove(); }, 320);
    layout(240);
    prog.textContent = done + ' of ' + N; bar.style.width = (done / N * 100) + '%';
    unread.textContent = pile.length ? pile.length + ' unread' : 'Inbox clear';
  }
  function reset() {
    timers.forEach(clearTimeout); timers = []; pile = [];
    strip.querySelectorAll('.note').forEach(function (n) { n.remove(); });
    strip.style.transitionDuration = '0s'; cam(0); void strip.offsetWidth; strip.style.transitionDuration = '';
    machine.classList.remove('on'); outs.forEach(function (o) { o.classList.remove('on'); });
    stage.classList.remove('run', 'fade'); more.classList.remove('on');
    unread.textContent = ''; prog.textContent = ''; bar.style.width = '0';
  }

  function cycle() {
    reset();
    // Act 1: the pile-up
    var t = 500, gap = 950;
    ITEMS.forEach(function (it) {
      (function (at, g) { later(function () { add(it, Math.max(150, Math.min(400, g * 0.7))); }, at); })(t, gap);
      t += gap; gap = Math.max(150, gap * 0.8);
    });
    // Act 2: slide down, reveal the machine, feed the pile through it
    t += 900;
    later(function () { cam(210); machine.classList.add('on'); }, t);
    t += 1250;
    later(function () { stage.classList.add('run'); }, t);
    for (var i = 1; i <= N; i++) { (function (k, at) { later(function () { feed(k); }, at); })(i, t + 350 + i * 210); }
    t += 350 + N * 210 + 500;
    later(function () { stage.classList.remove('run'); prog.textContent = 'Done'; }, t);
    // Act 3: slide down again and reveal the results one at a time
    t += 350;
    later(function () { cam(540); }, t);
    outs.forEach(function (o, k) { later(function () { o.classList.add('on'); }, t + 800 + k * 750); });
    t += 800 + outs.length * 750 + 5200;
    later(function () { stage.classList.add('fade'); }, t);
    later(function () { if (visible) cycle(); else running = false; }, t + 700);
  }

  if (reduce) {               // no motion: show the results
    cam(540); machine.classList.add('on'); outs.forEach(function (o) { o.classList.add('on'); });
    prog.textContent = 'Done'; bar.style.width = '100%';
    return;
  }
  new IntersectionObserver(function (es) {
    visible = es[0].isIntersecting;
    if (visible && !running) { running = true; cycle(); }
  }, { threshold: 0.2 }).observe(fit);
})();
