(function () {
  'use strict';
  var root = document.documentElement;
  var $ = function (s) { return document.querySelector(s); };
  var all = function (s) { return [].slice.call(document.querySelectorAll(s)); };
  var EMAIL = 'devendramukati97@gmail.com', PHONE = '917470533937';

  /* opening titles: letters drift apart in slow motion; any input skips them */
  if (root.classList.contains('opening') && $('.intro p')) (function () {
    var p = $('.intro p'), text = p.textContent, mid = (text.length - 1) / 2, started = false;
    clearTimeout(window.introGuard);
    p.textContent = '';
    text.split('').forEach(function (ch, i) {
      var s = document.createElement('span'); s.textContent = ch;
      s.style.setProperty('--at', i - mid); s.style.setProperty('--far', Math.abs(i - mid)); p.appendChild(s);
    });
    var skips = ['wheel', 'pointerdown', 'keydown', 'touchstart'];
    function end() {
      root.classList.remove('opening', 'roll');
      skips.forEach(function (t) { removeEventListener(t, end); });
      dispatchEvent(new Event('intro-end'));
    }
    function roll() {
      if (started || !root.classList.contains('opening')) return;
      started = true; root.classList.add('roll'); dispatchEvent(new Event('intro-roll')); setTimeout(end, 5400);
    }
    skips.forEach(function (t) { addEventListener(t, end, { passive: true }); });
    // wait briefly for the title font so the name does not change shape mid-way
    if (document.fonts && document.fonts.load) document.fonts.load('300 40px Jost').then(roll, roll);
    setTimeout(roll, 1200);
  })();

  /* toast */
  var toast = $('#toast'), toastTimer;
  function say(text) {
    toast.textContent = text; toast.classList.add('on');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { toast.classList.remove('on'); }, 2200);
  }
  function copyEmail() {
    if (!navigator.clipboard) return say(EMAIL);
    navigator.clipboard.writeText(EMAIL).then(function () { say('Email address copied'); }, function () { say(EMAIL); });
  }
  if ($('#copy')) $('#copy').onclick = copyEmail;

  /* menu */
  var menu = $('#menu'), nav = $('#nav');
  function setMenu(open) { nav.classList.toggle('open', open); menu.setAttribute('aria-expanded', open); }
  menu.onclick = function () { setMenu(!nav.classList.contains('open')); };
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('click', function (e) { if (!e.target.closest('.header')) setMenu(false); });

  /* pause motion */
  var motion = $('#motion');
  function labelMotion() {
    var t = root.classList.contains('still') ? 'Play motion' : 'Pause motion';
    motion.title = t; motion.setAttribute('aria-label', t);
  }
  motion.onclick = function () {
    var still = root.classList.toggle('still');
    try { localStorage.setItem('dm-still', still ? '1' : '0'); } catch (e) {}
    labelMotion();
  };
  labelMotion();

  /* ambient sound: soft filtered noise that gets deeper as you travel */
  var sound = $('#sound'), audio, gain, filter;
  if (sound) sound.onclick = function () {
    var on = sound.getAttribute('aria-pressed') !== 'true';
    if (!audio) {
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      audio = new AC();
      var b = audio.createBuffer(1, audio.sampleRate * 6, audio.sampleRate), d = b.getChannelData(0), v = 0, i;
      for (i = 0; i < d.length; i++) { v = (v + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = v * 3; }
      // blend the end into the start so the loop has no click
      var n = audio.sampleRate / 2, end = d.length - n;
      for (i = 0; i < n; i++) d[end + i] = d[end + i] * (1 - i / n) + d[0] * (i / n);
      var src = audio.createBufferSource(); src.buffer = b; src.loop = true;
      filter = audio.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 500;
      gain = audio.createGain(); gain.gain.value = 0;
      src.connect(filter); filter.connect(gain); gain.connect(audio.destination); src.start();
    }
    audio.resume();
    gain.gain.setTargetAtTime(on ? .35 : 0, audio.currentTime, .5);
    sound.setAttribute('aria-pressed', on);
  };
  var TONE = { galaxy: 420, solar: 420, space: 380, air: 1100, ocean: 850, deep: 190, finale: 700, dust: 700 };

  /* eased mouse wheel; touch, keyboard and trackpad zoom stay native */
  var goal = null, wheelRaf = 0, lastY = 0, lastT = 0;
  function stopWheel() { goal = null; if (wheelRaf) cancelAnimationFrame(wheelRaf); wheelRaf = 0; }
  function glide(now) {
    var k = 1 - Math.exp(-Math.min(now - lastT, 50) / 1000 * 9); lastT = now;
    if (Math.abs(scrollY - lastY) > 4) return stopWheel();      // something else moved the page
    lastY += (goal - lastY) * k;
    if (Math.abs(goal - lastY) < .5) { scrollTo({ top: goal, behavior: 'instant' }); return stopWheel(); }
    scrollTo({ top: lastY, behavior: 'instant' }); wheelRaf = requestAnimationFrame(glide);
  }
  addEventListener('wheel', function (e) {
    if (e.ctrlKey || e.shiftKey || e.defaultPrevented || root.classList.contains('still') || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    if (e.target.closest && e.target.closest('dialog, textarea')) return;
    e.preventDefault();
    if (goal === null) { goal = lastY = scrollY; lastT = performance.now(); }
    var step = e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? innerHeight : 1);
    goal = Math.max(0, Math.min(root.scrollHeight - innerHeight, goal + step));
    if (!wheelRaf) wheelRaf = requestAnimationFrame(glide);
  }, { passive: false });
  ['keydown', 'pointerdown', 'touchstart'].forEach(function (t) { addEventListener(t, stopWheel, { passive: true }); });

  /* current stop: rail and sound */
  var rail = all('.rail a'), stops = all('[data-scene]'), queued = false;
  function whereAmI() {
    queued = false;
    var mid = innerHeight / 2, current = null, scene = 'space';
    rail.forEach(function (a) { if ($(a.getAttribute('href')).getBoundingClientRect().top <= mid) current = a; });
    rail.forEach(function (a) { if (a === current) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    stops.forEach(function (s) { if (s.getBoundingClientRect().top <= mid) scene = s.dataset.scene; });
    if (filter) filter.frequency.setTargetAtTime(TONE[scene] || 380, audio.currentTime, .8);
  }
  addEventListener('scroll', function () { if (!queued) { queued = true; requestAnimationFrame(whereAmI); } }, { passive: true });
  whereAmI();

  /* tall stops are centred on screen when you jump to them */
  function go(hash, smooth) {
    var el = document.getElementById(hash.slice(1)); if (!el) return false;
    stopWheel();
    var r = el.getBoundingClientRect(), y = r.top + scrollY;
    if (el.matches('.stop') && innerWidth < 760) y += r.height - innerHeight * 1.38;
    else if (el.matches('.panel:not(.hero):not(.solar)')) y += (r.height - innerHeight) / 2;
    else if (el.matches('.solar')) y += r.height * .16;
    scrollTo({ top: y, behavior: smooth && !root.classList.contains('still') ? 'smooth' : 'instant' });
    return true;
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a || a.classList.contains('skip') || e.ctrlKey || e.metaKey || e.shiftKey) return;
    var hash = a.getAttribute('href');
    if (go(hash, true)) { e.preventDefault(); history.pushState(null, '', hash); }
  });
  addEventListener('popstate', function () { if (location.hash) go(location.hash, false); });
  addEventListener('load', function () { if (location.hash) go(location.hash, false); });

  /* fade text in */
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } });
    }, { threshold: .12 });
    all('.reveal').forEach(function (el) { io.observe(el); });
  } else all('.reveal').forEach(function (el) { el.classList.add('on'); });

  /* contact form: hands the message to WhatsApp or the email app */
  var form = $('#contact-form');
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = new FormData(form), reason = f.get('reason');
    var text = 'Hi Devendra, this is ' + f.get('name') + '.\n' + reason + '.\n\n' + f.get('message');
    if (e.submitter && e.submitter.value === 'email') location.href = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent(reason) + '&body=' + encodeURIComponent(text);
    else window.open('https://wa.me/' + PHONE + '?text=' + encodeURIComponent(text), '_blank', 'noopener');
  });

  /* search */
  var box = $('#palette'), input = box.querySelector('input'), list = $('#results'), items = [], shown = [], at = 0;
  all('[data-name]').forEach(function (s) { items.push({ t: s.dataset.name, k: 'Section', run: function () { go('#' + s.id, true); } }); });
  [['Home', 'index.html'], ['Freelance services', 'freelance.html'], ['Plan a project', 'freelance.html#plan'], ['Portfolio: experience, projects, skills', 'portfolio.html']].forEach(function (p) {
    items.push({ t: p[0], k: 'Page', run: function () { location.href = p[1]; } });
  });
  all('.card').forEach(function (a) { items.push({ t: a.querySelector('h3').textContent, k: 'Project', run: function () { window.open(a.href, '_blank', 'noopener'); } }); });
  items.push({ t: 'Copy email address', k: 'Action', run: copyEmail });
  all('.footer nav a').forEach(function (a) { items.push({ t: a.textContent, k: 'Profile', run: function () { window.open(a.href, '_blank', 'noopener'); } }); });
  function render() {
    var q = input.value.trim().toLowerCase();
    shown = items.filter(function (i) { return (i.t + ' ' + i.k).toLowerCase().indexOf(q) > -1; });
    at = Math.max(0, Math.min(at, shown.length - 1));
    list.textContent = '';
    shown.forEach(function (it, i) {
      var li = document.createElement('li'), k = document.createElement('span');
      li.id = 'r' + i; li.setAttribute('role', 'option'); li.setAttribute('aria-selected', i === at);
      li.textContent = it.t; k.textContent = it.k; li.appendChild(k);
      li.onclick = function () { choose(i); };
      list.appendChild(li);
    });
    if (!shown.length) { var none = document.createElement('li'); none.textContent = 'Nothing found. Try “projects” or “contact”.'; list.appendChild(none); }
    if (shown.length) { input.setAttribute('aria-activedescendant', 'r' + at); list.children[at].scrollIntoView({ block: 'nearest' }); }
    else input.removeAttribute('aria-activedescendant');
  }
  function choose(i) { var it = shown[i]; if (!it) return; box.close(); it.run(); }
  function openSearch() { if (box.open || !box.showModal) return; input.value = ''; at = 0; box.showModal(); render(); input.focus(); }
  $('#open-search').onclick = openSearch;
  input.oninput = function () { at = 0; render(); };
  input.onkeydown = function (e) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); at = (at + (e.key === 'ArrowDown' ? 1 : -1) + shown.length) % (shown.length || 1); render(); }
    else if (e.key === 'Enter') { e.preventDefault(); choose(at); }
  };
  box.onclick = function (e) { if (e.target === box) box.close(); };
  addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSearch(); }
    if (e.key === 'Escape') setMenu(false);
  });
})();
