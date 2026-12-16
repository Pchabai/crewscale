// Hero motion graphic: phone notifications pile up faster and faster, get pulled into the
// Crewscale AI block, and come out as a short ordered list. Loops while on screen.
(function () {
  var stage = document.getElementById('flow');
  if (!stage) return;
  var chaos = stage.querySelector('.flow-chaos'), core = stage.querySelector('.flow-core'),
      rows = stage.querySelectorAll('.flow-tidy li'), tidy = stage.querySelector('.flow-tidy'),
      badge = stage.querySelector('.flow-badge b');
  // app: [background colour, white glyph]
  var APP = {
    msg:   ['#34C759', '<path fill="currentColor" d="M12 4c-4.7 0-8.5 3.1-8.5 7 0 2.2 1.2 4.1 3.2 5.400L6 20l3.9-1.700c.7.1 1.4.200 2.1.200 4.7 0 8.5-3.1 8.5-7s-3.8-7.5-8.5-7.500z"/>'],
    mail:  ['#1E88E5', '<rect x="3.5" y="6" width="17" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M4 7.500l8 5.5 8-5.5" fill="none" stroke="currentColor" stroke-width="1.8"/>'],
    phone: ['#E5484D', '<path fill="currentColor" d="M6.6 3.500h3l1.6 4.2-2 1.300a9.5 9.5 0 0 0 5.8 5.800l1.3-2 4.2 1.600v3a2 2 0 0 1-2.2 2A15.5 15.5 0 0 1 4.6 5.700a2 2 0 0 1 2-2.200z"/>'],
    vm:    ['#34C759', '<circle cx="7.5" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="16.5" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M7.5 15.200h9" stroke="currentColor" stroke-width="1.8"/>'],
    bill:  ['#F59E0B', '<path d="M7 3.500h7l3.5 3.500v13.500H7z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M10 12.500h5M10 16h3.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'],
    star:  ['#6B7280', '<path fill="currentColor" d="M12 3.500l2.6 5.3 5.9.800-4.3 4.1 1 5.800L12 16.800l-5.2 2.7 1-5.8-4.3-4.1 5.9-.800z"/>']
  };
  // [app, app label, title, text]
  var ITEMS = [
    ['phone', 'Phone', 'Missed Call', '(704) 555-0142'],
    ['msg', 'Messages', 'Mike R.', 'Can you come Thursday instead?'],
    ['mail', 'Mail', 'Quote request: 12 units', 'Hi, we manage a complex off Monroe Rd'],
    ['vm', 'Voicemail', '(980) 555-0117', '0:42 · New customer, please call back'],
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
  var AGO = ['now', 'now', '1m ago', 'now', '2m ago', 'now', '1m ago'];
  var timers = [], running = false, visible = false;
  var later = function (fn, ms) { timers.push(setTimeout(fn, ms)); };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function slots(n) {           // one slot per card: two columns, evenly spaced rows, shuffled within reason
    var w = chaos.clientWidth, h = chaos.clientHeight;
    var cw = w >= 440 ? Math.floor((w - 14) / 2) : Math.min(230, Math.floor(w * 0.64));
    var perCol = Math.ceil(n / 2), step = (h - 72) / Math.max(1, perCol - 1), out = [];
    for (var i = 0; i < n; i++) {
      var col = i % 2, row = Math.floor(i / 2);
      out.push({ w: cw, x: col ? w - cw : 0, y: row * step + (col ? step * 0.45 : 0) });
    }
    // visit rows in a scattered order so the pile grows all over, not top to bottom
    var order = [], k = 0; for (i = 0; i < n; i++) { order.push(out[k]); k = (k + 5) % n; }
    return order;
  }

  function note(i, n, slot) {
    var it = ITEMS[i % ITEMS.length], app = APP[it[0]], el = document.createElement('div');
    el.className = 'note';
    el.innerHTML = '<div class="app" style="background:' + app[0] + '"><svg viewBox="0 0 24 24">' + app[1] + '</svg></div>' +
      '<div class="body"><div class="meta"><span>' + it[1] + '</span><span>' + AGO[i % AGO.length] + '</span></div>' +
      '<strong>' + it[2] + '</strong><span class="txt">' + it[3] + '</span></div>';
    var h = chaos.clientHeight;
    el.style.width = slot.w + 'px';
    el.style.left = Math.round(slot.x + (Math.random() * 16 - 8)) + 'px';
    el.style.top = Math.round(Math.min(h - 70, slot.y + (Math.random() * 10 - 5))) + 'px';
    el.style.setProperty('--r', (Math.random() * 7 - 3.5).toFixed(1) + 'deg');
    el.style.zIndex = 10 + i;
    if (i > n * 0.55) el.classList.add('frantic');
    chaos.appendChild(el);
    return el;
  }

  function cycle() {
    timers.forEach(clearTimeout); timers = [];
    chaos.innerHTML = ''; tidy.classList.remove('on'); core.classList.remove('busy');
    rows.forEach(function (r) { r.classList.remove('on'); });
    badge.textContent = '0';
    var n = ITEMS.length, sl = slots(n), t = 400, gap = 900, cards = [];
    for (var i = 0; i < n; i++) {
      (function (i, at) {
        later(function () { cards.push(note(i, n, sl[i])); badge.textContent = i + 1; }, at);
      })(i, t);
      t += gap; gap = Math.max(110, gap * 0.78);   // faster and faster
    }
    var pull = t + 900;
    later(function () {
      core.classList.add('busy');
      var c = core.getBoundingClientRect();
      cards.forEach(function (el, k) {
        later(function () {
          var r = el.getBoundingClientRect();
          el.classList.remove('frantic'); el.classList.add('pull');
          el.style.transform = 'translate(' + (c.left + c.width / 2 - r.left - r.width / 2) + 'px,' +
            (c.top + c.height / 2 - r.top - r.height / 2) + 'px) scale(.1)';
          el.style.opacity = '0';
          badge.textContent = Math.max(0, cards.length - k - 1);
        }, k * 85);
      });
    }, pull);
    var out = pull + n * 85 + 550;
    later(function () { tidy.classList.add('on'); }, out);
    rows.forEach(function (r, k) { later(function () { r.classList.add('on'); }, out + 350 + k * 420); });
    later(function () { core.classList.remove('busy'); }, out + 350 + rows.length * 420);
    later(function () { if (visible) cycle(); else running = false; }, out + 350 + rows.length * 420 + 4500);
  }

  if (reduce) {   // no motion: show the end state
    tidy.classList.add('on'); rows.forEach(function (r) { r.classList.add('on'); });
    return;
  }
  new IntersectionObserver(function (es) {
    visible = es[0].isIntersecting;
    if (visible && !running) { running = true; cycle(); }
  }, { threshold: 0.25 }).observe(stage);
})();
