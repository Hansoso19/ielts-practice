/* Gửi kết quả bài làm của học viên về Google Sheets của lớp.
   Dùng chung cho mọi trang Listening/Reading. Nạp ở cuối <body>. */
(function () {
  'use strict';
  var ENDPOINT = window.RESULTS_ENDPOINT || 'https://script.google.com/macros/s/AKfycbxlh0JeDB_hZPRbYxncr62jHhmUqA2DL9exKdhE8GjkCPJYq5c1loukhXuaSqIcHewc9w/exec'; // URL Web App của Google Apps Script (…/exec)
  var CLASSES = ['IELTS 1-86', 'IELTS 2-77', 'IELTS 2-70', 'IELTS 3-68'];
  var KEY = 'ielts:student', QKEY = 'ielts:queue';

  function get(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }
  function put(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function me() { var s = get(KEY, null); return s && s.name && s.cls ? s : null; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ---------- nhận diện bài ---------- */
  function lessonInfo() {
    var src = (typeof CFG === 'object' && CFG && CFG.book)
      ? 'Cam ' + CFG.book + ' Test ' + CFG.test + ' Part ' + CFG.part
      : document.title + ' ' + decodeURIComponent(location.pathname.split('/').pop());
    var m = /(?:Cam(?:bridge)?)[\s_\-·,]*(\d+)\D*?Test[\s_\-·,]*(\d+)\D*?(Part|Passage)[\s_\-·,]*(\d+)/i.exec(src);
    var skill = typeof subm === 'function' ? 'Listening' : 'Reading';
    if (!m) return { skill: skill, lesson: document.title.slice(0, 60) };
    return { skill: skill, lesson: 'C' + m[1] + ' T' + m[2] + ' ' + (skill === 'Listening' ? 'P' : 'Ps') + m[4] };
  }

  /* ---------- gửi + hàng đợi khi mất mạng ---------- */
  function flush() {
    if (!ENDPOINT) return;
    var q = get(QKEY, []);
    if (!q.length) return;
    var item = q[0];
    fetch(ENDPOINT, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(item) })
      .then(function () { var r = get(QKEY, []); if (r.length && r[0].id === item.id) r.shift(); put(QKEY, r); toast('Đã gửi kết quả cho thầy ✓'); if (r.length) flush(); })
      .catch(function () { /* thử lại lần sau */ });
  }
  function send(d) {
    var s = me();
    if (!s) return;
    var info = lessonInfo();
    d.id = Date.now() + '-' + Math.random().toString(36).slice(2, 7);
    d.name = s.name; d.cls = s.cls; d.skill = info.skill; d.lesson = info.lesson; d.page = document.title;
    var q = get(QKEY, []); q.push(d); put(QKEY, q.slice(-50));
    flush();
  }

  /* ---------- giao diện: hộp nhập tên + lớp ---------- */
  var css = '#rs-ov{position:fixed;inset:0;background:rgba(15,23,42,.55);z-index:99999;display:flex;align-items:center;justify-content:center;font:15px/1.4 system-ui,Segoe UI,Arial,sans-serif}' +
    '#rs-bx{background:#fff;color:#111;border-radius:14px;padding:22px;width:min(92vw,380px);box-shadow:0 10px 40px rgba(0,0,0,.3)}' +
    '#rs-bx h3{margin:0 0 4px;font-size:19px}#rs-bx p{margin:0 0 14px;color:#555;font-size:13px}#rs-bx label{display:block;margin:10px 0 4px;font-weight:600}' +
    '#rs-bx input,#rs-bx select{width:100%;box-sizing:border-box;padding:9px 10px;border:1px solid #cbd5e1;border-radius:8px;font:inherit}' +
    '#rs-bx button{margin-top:16px;width:100%;padding:10px;border:0;border-radius:8px;background:#2563eb;color:#fff;font:inherit;font-weight:600;cursor:pointer}' +
    '#rs-er{color:#dc2626;font-size:13px;min-height:18px;margin-top:6px}' +
    '#rs-bd{position:fixed;left:10px;bottom:10px;z-index:9998;background:#fff;border:1px solid #cbd5e1;border-radius:20px;padding:4px 12px;font:12px system-ui,Arial,sans-serif;color:#334155;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.12)}' +
    '#rs-to{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);z-index:99999;background:#16a34a;color:#fff;border-radius:8px;padding:8px 14px;font:14px system-ui,Arial,sans-serif;transition:opacity .4s}' +
    '@media print{#rs-bd,#rs-to,#rs-ov{display:none!important}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  function toast(t) {
    var e = document.getElementById('rs-to'); if (e) e.remove();
    e = document.createElement('div'); e.id = 'rs-to'; e.textContent = t; document.body.appendChild(e);
    setTimeout(function () { e.style.opacity = '0'; setTimeout(function () { e.remove(); }, 500); }, 2200);
  }
  function badge() {
    var s = me(), b = document.getElementById('rs-bd');
    if (!b) { b = document.createElement('div'); b.id = 'rs-bd'; b.title = 'Đổi tên / lớp'; b.onclick = function () { ask(); }; document.body.appendChild(b); }
    b.innerHTML = s ? '👤 ' + esc(s.name) + ' · ' + esc(s.cls) + ' ✎' : '👤 Nhập tên và lớp';
  }
  function ask(cb) {
    if (document.getElementById('rs-ov')) return;
    var s = me() || {};
    var ov = document.createElement('div'); ov.id = 'rs-ov';
    ov.innerHTML = '<div id="rs-bx"><h3>Thông tin học viên</h3><p>Kết quả bài làm sẽ được gửi cho thầy theo lớp.</p>' +
      '<label>Họ và tên</label><input id="rs-n" placeholder="VD: Nguyễn Văn A" autocomplete="name" value="' + esc(s.name || '') + '">' +
      '<label>Lớp</label><select id="rs-c"><option value="">— Chọn lớp —</option>' +
      CLASSES.map(function (c) { return '<option' + (c === s.cls ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select>' +
      '<div id="rs-er"></div><button id="rs-ok">Bắt đầu</button></div>';
    document.body.appendChild(ov);
    var n = document.getElementById('rs-n'), c = document.getElementById('rs-c');
    function ok() {
      var nv = n.value.replace(/\s+/g, ' ').trim(), cv = c.value;
      if (!nv || !cv) { document.getElementById('rs-er').textContent = 'Vui lòng nhập họ tên và chọn lớp.'; return; }
      put(KEY, { name: nv, cls: cv }); ov.remove(); badge(); sync(); if (cb) cb();
    }
    document.getElementById('rs-ok').onclick = ok;
    n.onkeydown = function (e) { if (e.key === 'Enter') ok(); };
    setTimeout(function () { n.focus(); }, 50);
  }

  /* ---------- đồng bộ tên với trang bài ---------- */
  function sync() {
    var s = me(); if (!s) return;
    try {
      if (typeof subm === 'function' && typeof S === 'object') { // Listening
        var gate = !S.u || !S.u.ok || (typeof tab !== 'undefined' && tab === 'h');
        S.u = { name: s.name, cls: s.cls, ok: true };
        if (typeof save === 'function') save();
        if (gate && typeof go === 'function') go();
      } else if (typeof finish === 'function' && typeof ST === 'object') { // Reading
        NAME = s.name; if (typeof CLS !== 'undefined') CLS = s.cls;
        try { localStorage.setItem('ielts:name', s.name); localStorage.setItem('ielts:cls', s.cls); } catch (e) {}
        if (typeof loadVS === 'function') loadVS();
        if (ST.scr === 'name') { if (typeof go === 'function') go('home'); else { ST.scr = 'home'; render(); } }
        else if (ST.scr === 'home' && typeof render === 'function') render();
      }
    } catch (e) { console.warn('[results] sync', e); }
  }

  /* ---------- móc vào lúc nộp bài ---------- */
  function hookListening() {
    var t0 = 0, oStart = window.startT, oSub = window.subm, oGate = window.gateV;
    window.startT = function () { t0 = Date.now(); return oStart.apply(this, arguments); };
    window.gateV = function () { ask(); return oGate.apply(this, arguments); };
    window.subm = function () {
      var r = oSub.apply(this, arguments);
      try {
        var R = S[T.b], wrong = [], c = 0, lab = typeof L === 'function' ? L : function (n) { return n; };
        for (var n = 1; n <= 10; n++) {
          if (R.ok[n]) c++;
          else wrong.push('Q' + lab(n) + ': ' + (R.ans[n] || '(trống)') + ' → ' + (typeof SHOW !== 'undefined' && SHOW[n - 1] != null ? SHOW[n - 1] : ''));
        }
        send({ mode: T.b === 'e' ? 'Exam' : 'Practice', correct: c, total: 10, secs: t0 ? Math.round((Date.now() - t0) / 1000) : '', wrong: wrong });
      } catch (e) { console.warn('[results] listening', e); }
      return r;
    };
  }
  function hookReading() {
    var oFin = window.finish, oGo = window.go;
    if (typeof oGo === 'function') window.go = function (scr) { if (scr === 'name') { ask(); return; } return oGo.apply(this, arguments); };
    window.finish = function (Sx) {
      var was = Sx && Sx.done, r = oFin.apply(this, arguments);
      try {
        if (Sx && !was && Sx.done) {
          var wrong = Qs.filter(function (q) { return stat(Sx, q.n) !== 'ok'; }).map(function (q) {
            return 'Q' + q.n + ': ' + (Sx.ans[q.n] || '(trống)') + ' → ' + (typeof corr === 'function' ? corr(q.n) : '');
          });
          send({ mode: Sx.mode === 'exam' ? 'Exam' : 'Practice', correct: score(Sx), total: Qs.length, secs: Sx.elapsed || '', wrong: wrong });
        }
      } catch (e) { console.warn('[results] reading', e); }
      return r;
    };
  }

  try {
    if (typeof subm === 'function' && typeof startT === 'function') hookListening();
    else if (typeof finish === 'function' && typeof Qs !== 'undefined') hookReading();
  } catch (e) { console.warn('[results] hook', e); }

  badge();
  if (me()) sync(); else ask();
  flush();
  window.addEventListener('online', flush);
  window.__results = { send: send, lessonInfo: lessonInfo, me: me };
})();
