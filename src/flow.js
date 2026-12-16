// Hero motion graphic. Phone notifications arrive faster and faster, flow down into the AI
// tools, and tick up a simple summary. Everything moves on fixed tracks so it stays smooth,
// and the whole drawing scales as one piece to fit its column.
(function () {
  var fit = document.getElementById('flow');
  if (!fit) return;
  var stage = fit.querySelector('.flow-stage'), inbox = fit.querySelector('.flow-inbox'),
      clear = fit.querySelector('.flow-clear'), sum = fit.querySelector('.flow-sum'),
      pace = fit.querySelector('.flow-pace'), counts = {};
  fit.querySelectorAll('.flow-sum li').forEach(function (li) { counts[li.dataset.k] = li.querySelector('b'); });

  function scale() { stage.style.setProperty('--s', (fit.clientWidth / 400).toFixed(4)); }
  scale();
  if (window.ResizeObserver) new ResizeObserver(scale).observe(fit); else window.addEventListener('resize', scale);

  var APP = {   // [colour, glyph, summary row it feeds]
    phone: ['#E5484D', '<path fill="currentColor" d="M6.6 3.5h3l1.6 4.2-2 1.3a9.5 9.5 0 0 0 5.8 5.8l1.3-2 4.2 1.6v3a2 2 0 0 1-2.2 2A15.5 15.5 0 0 1 4.6 5.700a2 2 0 0 1 2-2.200z"/>', 'call'],
    vm:    ['#E5484D', '<circle cx="7.5" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="16.5" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M7.5 15.2h9" stroke="currentColor" stroke-width="1.8"/>', 'call'],
    msg:   ['#34C759', '<path fill="currentColor" d="M12 4c-4.7 0-8.5 3.1-8.5 7 0 2.2 1.2 4.1 3.2 5.400L6 20l3.9-1.700c.7.1 1.4.2 2.1.2 4.7 0 8.5-3.1 8.5-7S16.7 4 12 4z"/>', 'msg'],
    mail:  ['#1E88E5', '<rect x="3.5" y="6" width="17" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M4 7.5l8 5.5 8-5.5" fill="none" stroke="currentColor" stroke-width="1.8"/>', 'mail'],
    bill:  ['#F59E0B', '<path d="M7 3.5h7l3.5 3.5v13.500H7z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M10 12.5h5M10 16h3.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>', 'bill'],
    star:  ['#6B7280', '<path fill="currentColor" d="M12 3.5l2.6 5.3 5.9.8-4.3 4.1 1 5.800L12 16.800l-5.2 2.7 1-5.8-4.3-4.1 5.9-.8z"/>', 'star']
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
  var SLOT = 68, timers = [], running = false, visible = false, live = [];
  var later = function (fn, ms) { timers.push(setTimeout(fn, ms)); };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function bump(k) {
    var b = counts[k]; b.textContent = (+b.textContent) + 1;
    b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
  }
  function place(el, slot, ms) {          // slots 0-2 are visible; slot 3 is the drop into the machine
    el.style.transitionDuration = ms + 'ms';
    if (slot < 3) { el.style.transform = 'translateY(' + slot * SLOT + 'px)'; el.style.opacity = '1'; }
    else { el.style.transform = 'translateY(' + (3 * SLOT - 6) + 'px) scale(.14)'; el.style.opacity = '0'; }
  }
  function step(item, ms) {               // push everything down one slot, optionally adding a new card on top
    live.forEach(function (o) { o.slot++; place(o.el, o.slot, ms); });
    var gone = live.filter(function (o) { return o.slot >= 3; });
    live = live.filter(function (o) { return o.slot < 3; });
    gone.forEach(function (o) {
      later(function () { bump(APP[o.app][2]); }, ms * 0.8);
      later(function () { o.el.remove(); }, ms + 60);
    });
    if (!item) return;
    var app = APP[item[0]], el = document.createElement('div');
    el.className = 'note';
    el.innerHTML = '<div class="app" style="background:' + app[0] + '"><svg viewBox="0 0 24 24">' + app[1] + '</svg></div>' +
      '<div class="body"><div class="meta"><span>' + item[1] + '</span><span>now</span></div><strong>' + item[2] +
      '</strong><span class="txt">' + item[3] + '</span></div>';
    el.style.transform = 'translateY(-' + SLOT + 'px)'; el.style.opacity = '0';
    inbox.appendChild(el); void el.offsetWidth;
    live.push({ el: el, slot: 0, app: item[0] });
    place(el, 0, ms);
  }

  function finalState() {
    var tot = {}; ITEMS.forEach(function (it) { var k = APP[it[0]][2]; tot[k] = (tot[k] || 0) + 1; });
    for (var k in counts) counts[k].textContent = tot[k] || 0;
    clear.classList.add('on'); sum.classList.add('done');
  }

  function cycle() {
    timers.forEach(clearTimeout); timers = []; live = [];
    inbox.querySelectorAll('.note').forEach(function (n) { n.remove(); });
    for (var k in counts) counts[k].textContent = '0';
    clear.classList.remove('on'); sum.classList.remove('done'); stage.classList.remove('fade');
    stage.classList.add('run'); pace.textContent = '';
    var t = 500, gap = 1150;
    ITEMS.forEach(function (it, i) {
      (function (at, g) {
        later(function () {
          step(it, Math.max(170, Math.min(420, g * 0.7)));
          pace.textContent = g < 330 ? 'All at once' : g < 700 ? 'Picking up' : '';
        }, at);
      })(t, gap);
      t += gap; gap = Math.max(240, gap * 0.82);        // faster and faster
    });
    for (var j = 0; j < 3; j++) { (function (at) { later(function () { step(null, 300); }, at); })(t + j * 330); }
    var end = t + 3 * 330 + 400;
    later(function () { stage.classList.remove('run'); pace.textContent = ''; clear.classList.add('on'); sum.classList.add('done'); }, end);
    later(function () { stage.classList.add('fade'); }, end + 4600);
    later(function () { if (visible) cycle(); else running = false; }, end + 5200);
  }

  if (reduce) { finalState(); return; }   // no motion: show the result
  new IntersectionObserver(function (es) {
    visible = es[0].isIntersecting;
    if (visible && !running) { running = true; cycle(); }
  }, { threshold: 0.2 }).observe(fit);
})();
