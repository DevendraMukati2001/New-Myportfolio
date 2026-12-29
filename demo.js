/* The sample business system, and the project planner on the freelance page. */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var PHONE = '917470533937', EMAIL = 'devendramukati97@gmail.com';
  function wa(text) { return 'https://wa.me/' + PHONE + '?text=' + encodeURIComponent(text); }
  function el(tag, props, kids) {
    var n = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) { if (k in n) n[k] = props[k]; else n.setAttribute(k, props[k]); });
    (kids || []).forEach(function (c) { n.append(c); });
    return n;
  }

  /* ---------- sample system ---------- */
  var mini = $('#mini');
  if (mini) (function () {
    var EN = { total: 'Total', got: 'Received', due: 'Due', paid: 'Paid', add: 'Add', bill: 'Bill', remind: 'Remind', back: 'Back', name: 'Your business', other: 'हिन्दी', item: 'Details', amount: 'Amount', thanks: 'Thank you!', msg: function (e, b) { return 'Hello ' + e[0] + ', ' + rs(e[2]) + ' is due for ' + e[1] + '. Thank you, ' + b; } };
    var HI = { total: 'कुल', got: 'मिला', due: 'बाकी', paid: 'जमा', add: 'जोड़ें', bill: 'बिल', remind: 'याद दिलाएँ', back: 'वापस', name: 'आपका व्यवसाय', other: 'English', item: 'विवरण', amount: 'रकम', thanks: 'धन्यवाद!', msg: function (e, b) { return 'नमस्ते ' + e[0] + ', ' + e[1] + ' के ' + rs(e[2]) + ' बाकी हैं। धन्यवाद, ' + b; } };
    // label, colour, person in English and Hindi, sample entries: who, what, amount, paid
    var TRADES = [
      ['Shop', '#3448d8', 'Customer', 'ग्राहक', [['Sunita', 'Table fan', 1850, true], ['Rakesh', 'Pressure cooker', 2400, false], ['Farhan', 'Switch board, 4', 720, true]]],
      ['Coaching', '#7a3fc4', 'Student', 'विद्यार्थी', [['Aarav', 'Maths, monthly fee', 1500, true], ['Pooja', 'Science, monthly fee', 1500, false], ['Kabir', 'Admission fee', 3000, true]]],
      ['Clinic', '#0b7a75', 'Patient', 'मरीज़', [['Meena', 'Check-up', 400, true], ['Suresh', 'Blood test', 850, false], ['Zoya', 'Follow-up visit', 200, true]]],
      ['Real estate', '#a34a12', 'Buyer', 'खरीदार', [['Nitin', 'Plot token amount', 25000, true], ['Kavita', 'Site visit booking', 1000, false], ['Imtiaz', 'Agreement fee', 8000, false]]],
      ['Services', '#1d6b35', 'Client', 'ग्राहक', [['Vikas', 'AC servicing', 900, true], ['Neha', 'House cleaning', 2200, false], ['Gopal', 'Plumbing repair', 650, true]]]
    ];
    var trade = 0, hindi = false, open = -1, rows = [];
    var L = function () { return hindi ? HI : EN; };
    var biz = $('#biz'), ask = $('#ask');
    function rs(n) { return '₹' + n.toLocaleString('en-IN'); }
    function label() { return biz.value.trim() || L().name; }
    function load(i) { trade = i; open = -1; rows = TRADES[i][4].map(function (r) { return r.slice(); }); draw(); }
    function button(text, cls, fn, more) { var b = el('button', { type: 'button', className: cls, textContent: text }); if (more) b.setAttribute('aria-label', more); b.onclick = fn; return b; }
    function draw(focus) {
      var t = L(), T = TRADES[trade], sum = 0, got = 0;
      rows.forEach(function (r) { sum += r[2]; if (r[3]) got += r[2]; });
      mini.lang = hindi ? 'hi' : 'en'; mini.style.setProperty('--mini', T[1]); mini.textContent = '';
      mini.append(el('div', { className: 'mini-top' }, [el('strong', { textContent: label() }), button(t.other, 'mini-lang', function () { hindi = !hindi; draw('.mini-lang'); })]));
      if (open > -1) {
        var r = rows[open];
        mini.append(el('div', { className: 'mini-bill' }, r[3]
          ? [el('h3', { textContent: t.bill + ' #' + (101 + open) }), el('p', { textContent: r[0] }), el('p', { className: 'mini-line' }, [el('span', { textContent: r[1] }), el('b', { textContent: rs(r[2]) })]), el('p', { textContent: t.paid + '. ' + t.thanks })]
          : [el('h3', { textContent: t.remind }), el('p', { className: 'bubble', textContent: t.msg(r, label()) })]));
        mini.lastChild.append(button(t.back, 'mini-btn', function () { var i = open; open = -1; draw('[data-i="' + i + '"]'); }));
      } else {
        mini.append(el('dl', {}, [[t.total, sum], [t.got, got], [t.due, sum - got]].map(function (x) { return el('div', {}, [el('dt', { textContent: x[0] }), el('dd', { textContent: rs(x[1]) })]); })));
        var bar = el('i'); bar.style.width = (sum ? got / sum * 100 : 0) + '%'; mini.append(el('div', { className: 'mini-bar' }, [bar]));
        var who = T[hindi ? 3 : 2];
        var f = el('form', { className: 'mini-add' }, [
          el('input', { name: 'who', required: true, maxLength: 24, placeholder: who, 'aria-label': who, autocomplete: 'off' }),
          el('input', { name: 'what', required: true, maxLength: 28, placeholder: t.item, 'aria-label': t.item, autocomplete: 'off' }),
          el('input', { name: 'sum', required: true, type: 'number', min: 1, max: 9999999, placeholder: '₹', 'aria-label': t.amount }),
          el('button', { className: 'mini-btn main', textContent: t.add })]);
        f.onsubmit = function (e) {
          e.preventDefault(); var d = new FormData(f);
          rows.unshift([d.get('who').trim() || who, d.get('what').trim() || t.item, Math.round(+d.get('sum')), false]); rows = rows.slice(0, 5); draw('[name=who]');
        };
        mini.append(f, el('ul', {}, rows.map(function (r, i) {
          var state = button(r[3] ? t.paid : t.due, 'mini-state' + (r[3] ? ' ok' : ''), function () { r[3] = !r[3]; draw('[data-s="' + i + '"]'); }, r[0] + ': ' + (r[3] ? t.paid : t.due));
          state.setAttribute('data-s', i);
          var act = button(r[3] ? t.bill : t.remind, 'mini-btn', function () { open = i; draw('.mini-bill button'); }, (r[3] ? t.bill : t.remind) + ': ' + r[0]);
          act.setAttribute('data-i', i);
          return el('li', {}, [el('span', {}, [el('b', { textContent: r[0] }), el('small', { textContent: r[1] })]), el('span', { className: 'sum', textContent: rs(r[2]) }), state, act]);
        })));
      }
      ask.href = wa('Hi Devendra, I tried the sample system on your website.\nBusiness: ' + (biz.value.trim() || '(name)') + '\nType: ' + T[0] + '\nI would like something like this.');
      if (focus) { var n = mini.querySelector(focus); if (n) n.focus({ preventScroll: true }); }
    }
    TRADES.forEach(function (T, i) {
      var r = el('input', { type: 'radio', name: 'trade', checked: !i }); r.onchange = function () { load(i); };
      $('#trades').append(el('label', {}, [r, el('span', { textContent: T[0] })]));
    });
    biz.oninput = function () { draw(); };
    load(0);
  })();

  /* ---------- planner ---------- */
  var plan = $('#planner');
  if (plan) (function () {
    var KEYS = ['Project', 'Features', 'Start', 'Problem', 'Business', 'Budget'], brief = $('#brief');
    function values() { var d = new FormData(plan); return KEYS.map(function (k) { return [k, d.getAll(k).join(', ').trim()]; }); }
    function draw() {
      brief.textContent = '';
      values().forEach(function (v) { brief.append(el('div', {}, [el('dt', { textContent: v[0] }), el('dd', { textContent: v[1] || 'Not filled in yet', className: v[1] ? '' : 'empty' })])); });
    }
    plan.addEventListener('input', draw); draw();
    document.querySelectorAll('[data-kind]').forEach(function (a) {
      a.addEventListener('click', function () { plan.querySelectorAll('[name=Project]').forEach(function (r) { r.checked = r.value === a.dataset.kind; }); draw(); });
    });
    plan.addEventListener('submit', function (e) {
      e.preventDefault();
      var filled = values().filter(function (v) { return v[1]; }), toast = $('#toast'), how = e.submitter ? e.submitter.value : 'whatsapp';
      var say = function (t) { toast.textContent = t; toast.classList.add('on'); setTimeout(function () { toast.classList.remove('on'); }, 2400); };
      if (!filled.length) return say('Choose at least one thing first');
      var text = 'Hi Devendra, here is my project brief.\n' + filled.map(function (v) { return v[0] + ': ' + v[1]; }).join('\n');
      if (how === 'copy') {
        if (!navigator.clipboard) return say('Copying is not available here');
        navigator.clipboard.writeText(text).then(function () { say('Brief copied'); }, function () { say('Copying is not available here'); });
      } else if (how === 'email') location.href = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent('Project brief') + '&body=' + encodeURIComponent(text);
      else window.open(wa(text), '_blank', 'noopener');
    });
  })();
})();
