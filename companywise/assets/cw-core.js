/* CompanyWise 자료 창구 + 공통 상태 화면 (plan/phase-3/07)
   개발 때 바꿀 곳은 CW.provider 하나: provider(name, params) → Promise<{ total, page, size, rows }>
   지금은 assets/data/<name>.js 에 담은 대표 자료가 답함(파일을 바로 열어도 되도록 fetch 대신 스크립트로 읽음) */
(function () {
  var CW = window.CW = window.CW || {}, box = {}, wait = {};
  CW.sample = function (name, data) { box[name] = data; };
  function load(name) {
    if (box[name]) return Promise.resolve(box[name]);
    return wait[name] = wait[name] || new Promise(function (ok, no) {
      var s = document.createElement('script'); s.src = 'assets/data/' + name + '.js';
      s.onload = function () { box[name] ? ok(box[name]) : no(new Error('empty')); };
      s.onerror = function () { delete wait[name]; s.remove(); no(new Error('load')); };
      document.head.appendChild(s);
    });
  }
  CW.provider = function (name, p) {
    return load(name).then(function (d) { return { total: d.rows.length, page: p.page, size: p.size, rows: d.rows.slice((p.page - 1) * p.size, p.page * p.size) }; });
  };
  var qs = new URLSearchParams(location.search), force = qs.get('cw');  /* ?cw=loading · empty · error : 상태 화면 확인용 */
  CW.query = function (name, params) {
    if (force === 'loading') return new Promise(function () {});
    if (force === 'error') return Promise.reject(new Error('forced'));
    if (force === 'empty') return Promise.resolve({ total: 0, page: 1, size: params.size, rows: [] });
    return CW.provider(name, params);
  };

  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  /* 상태 화면: kind = loading · empty · error. o = { title, text, actions: [{ label, href | click }] } */
  CW.state = function (kind, o) {
    o = o || {}; var w = el('div', 'cw-state cw-' + kind);
    if (kind === 'loading') {
      w.setAttribute('role', 'status'); w.appendChild(el('span', 'sr-only', o.title || '자료를 불러오고 있습니다.'));
      for (var i = 0; i < (o.lines || 6); i++) w.appendChild(el('i', 'cw-bone'));
      return w;
    }
    w.setAttribute('role', kind === 'error' ? 'alert' : 'status');
    w.appendChild(el('p', 'cw-state-t', o.title || (kind === 'error' ? '자료를 불러오지 못했습니다.' : '조회된 자료가 없습니다.')));
    var tx = o.text || (kind === 'error' ? '잠시 후 다시 시도해 주세요.' : ''); if (tx) w.appendChild(el('p', 'cw-state-d', tx));
    if (o.actions) {
      var a = el('div', 'cw-state-a');
      o.actions.forEach(function (x) { var b = el(x.href ? 'a' : 'button', 'cw-btn', x.label); if (x.href) b.href = x.href; else { b.type = 'button'; b.addEventListener('click', x.click); } a.appendChild(b); });
      w.appendChild(a);
    }
    return w;
  };

  /* 쪽 번호: 앞뒤 2쪽과 처음 · 끝 */
  CW.pager = function (nav, page, pages, go) {
    nav.textContent = ''; nav.hidden = pages < 2; if (pages < 2) return;
    function b(t, p, lab, cur) {
      var x = el('button', cur !== undefined ? 'cw-pg' : 'cw-pg-t', t); x.type = 'button'; if (lab) x.setAttribute('aria-label', lab);
      if (cur) x.setAttribute('aria-current', 'page'); x.disabled = p < 1 || p > pages; x.addEventListener('click', function () { if (p !== page) go(p); }); nav.appendChild(x);
    }
    b('‹ 이전', page - 1);
    var last = 0;
    for (var i = 1; i <= pages; i++) {
      if (i !== 1 && i !== pages && Math.abs(i - page) > (page < 3 || page > pages - 2 ? 3 : 2)) continue;
      if (i - last > 1) nav.appendChild(el('span', 'cw-pg-gap', '…'));
      b(String(i), i, i + '쪽', i === page); last = i;
    }
    b('다음 ›', page + 1);
  };

  /* 목록: <div data-cw-list="자료 이름" data-size="20"> 안의 표 첫 줄 모양(칸 class)을 본떠 줄을 그림 */
  function list(w) {
    var name = w.dataset.cwList, size = +w.dataset.size || 20, tb = w.querySelector('tbody'), scr = w.querySelector('.overflow-x-auto'), nav = w.querySelector('[data-cw-pager]'), info = w.querySelector('[data-cw-info]');
    var tpl = tb.rows[0].cloneNode(true), signed = (w.dataset.signed || '').split(',').filter(Boolean).map(Number), seq = 0, st = null;
    function cell(td, v, i) {
      td.textContent = '';
      var s = v == null || String(v).trim() === '' ? '—' : String(v), n = parseFloat(s.replace(/[^0-9.\-−]/g, '').replace('−', '-'));
      var sp = el('span', 'num' + (signed.indexOf(i) > -1 && n ? n > 0 ? ' text-up' : ' text-down' : s === '—' ? ' text-ink-3' : ''), signed.indexOf(i) > -1 && n ? (n > 0 ? '+' : '−') + s.replace(/^[+\-−]/, '') : s.replace(/^-(?=\d)/, '−'));
      td.appendChild(sp);
    }
    function put(node) { if (st) st.remove(); st = node; scr.hidden = !!node; if (node) scr.after(node); }
    function go(page, focus) {
      var me = ++seq, t = setTimeout(function () { if (me === seq) { put(CW.state('loading')); nav.hidden = true; } }, 150);
      CW.query(name, { page: page, size: size }).then(function (r) {
        clearTimeout(t); if (me !== seq) return;  /* 늦게 온 이전 답은 버림 */
        var pages = Math.ceil(r.total / size) || 1;
        info.textContent = '총 ' + r.total.toLocaleString() + (w.dataset.unit || '건') + (pages > 1 ? ' · ' + page + ' / ' + pages + '쪽' : '');
        if (!r.total) { put(CW.state('empty')); nav.hidden = true; return; }
        put(null); tb.textContent = '';
        r.rows.forEach(function (row) { var tr = tpl.cloneNode(true); [].forEach.call(tr.cells, function (td, i) { cell(td, row[i], i); }); tb.appendChild(tr); });
        CW.pager(nav, page, pages, function (p) { go(p, true); });
        if (focus) { info.tabIndex = -1; info.focus({ preventScroll: true }); if (info.getBoundingClientRect().top < 12) info.scrollIntoView({ block: 'start' }); }
        dispatchEvent(new Event('cw-relayout'));
      }).catch(function () {
        clearTimeout(t); if (me !== seq) return;
        put(CW.state('error', { actions: [{ label: '다시 시도', click: function () { go(page, true); } }] })); nav.hidden = true;
      });
    }
    go(1);
  }

  /* 다른 종목: 주소의 ?cmp_cd= 가 이 쪽 자료의 종목과 다르면, 이전 종목 숫자를 남기지 않고 빈 화면으로 */
  function other() {
    var main = document.getElementById('content'), own = document.documentElement.dataset.own, code = (qs.get('cmp_cd') || '').replace(/^A/, ''), nm = qs.get('cmp_nm') || '';
    if (!own) return false;
    var hit = (window.CW_STOCKS || []).concat(window.CW_ETFS || []).filter(function (s) { return s[1] === code || nm && s[0] === nm; })[0];
    if (hit) { nm = hit[0]; code = hit[1]; }
    if (!(code && code !== own) && !(nm && !code)) return false;
    var tab = document.querySelector('.co-bar a[aria-current]'), what = tab ? tab.textContent.trim() : 'ETF/ETN', known = !!nm;
    var hero = el('section', 'cw-hero'), in_ = el('div', 'cw-hero-in'), h1 = el('h1', '', nm || '종목을 찾을 수 없습니다'); hero.appendChild(in_); in_.appendChild(h1);
    if (code) h1.appendChild(el('span', 'num', code));
    main.querySelectorAll('[data-co-phone],[data-co-full],[data-co-mini],[data-co-toggle]').forEach(function (n) { n.remove(); });
    main.insertBefore(hero, main.firstChild);
    document.querySelectorAll('.co-bar nav a').forEach(function (a) { a.href = a.getAttribute('href').split('?')[0] + location.search; });
    document.title = (nm || code) + ' - ' + what + (tab ? ' - 기업모니터' : '') + ' | CompanyWise';
    var fr = document.querySelector('[data-dart]');
    if (fr && known && code) { fr.dataset.dart = code; return true; }  /* 금감원공시는 종목코드만 바꾸면 됨 */
    var body = document.querySelector('[data-cw-body]'); body.textContent = '';
    body.appendChild(CW.state('empty', {
      title: known ? nm + '의 ' + what + ' 자료가 없습니다.' : '종목코드를 확인해 주세요.', text: known ? '다른 메뉴를 보거나 다른 종목을 찾아보세요.' : '입력한 종목코드와 일치하는 종목이 없습니다.',
      actions: [{ label: '다른 종목 찾기', click: function () { setTimeout(function () { var q = document.getElementById('q'); if (!q.offsetParent) { document.querySelector('[data-toggle="m-search"]')._set(true); q = document.getElementById('q-m'); } q.focus(); scrollTo(0, 0); }, 0); }  /* 바로 열면 이 클릭이 「바깥 누름」으로 읽혀 다시 닫힘 */ }]
    }));
    return true;
  }

  /* 금감원공시: DART 화면. 막히거나 늦으면 위의 새 창 링크로 볼 수 있음 */
  function dart() {
    var w = document.querySelector('[data-dart]'); if (!w) return;
    var u = 'https://dart.fss.or.kr/html/search/SearchCompanyIR_M.html?textCrpNM=' + encodeURIComponent(w.dataset.dart), f = document.createElement('iframe'), ld = CW.state('loading', { title: '금감원 공시를 불러오고 있습니다.', lines: 8 });
    var a = document.querySelector('[data-dart-link]'); if (a) a.href = u;
    f.title = '금융감독원 전자공시시스템 공시서류검색'; f.src = u; f.className = 'cw-dart';
    if (force === 'loading') { w.appendChild(ld); return; }
    function fail() { ld.remove(); f.remove(); w.appendChild(CW.state('error', { title: '금감원 공시를 불러오지 못했습니다.', text: 'DART 에서 직접 볼 수 있습니다.', actions: [{ label: '다시 시도', click: function () { w.textContent = ''; dart(); } }] })); }
    if (force === 'error' || !navigator.onLine) { fail(); return; }
    w.appendChild(ld); w.appendChild(f); f.style.visibility = 'hidden';
    var t = setTimeout(fail, 15000);
    f.addEventListener('load', function () { clearTimeout(t); ld.remove(); f.style.visibility = ''; });
  }

  var gone = other();
  if (!gone && force && document.querySelector('[data-cw-body]') && !document.querySelector('[data-cw-list],[data-dart]')) {
    var b = document.querySelector('[data-cw-body]'); b.textContent = '';
    b.appendChild(CW.state(force, force === 'error' ? { actions: [{ label: '다시 시도', click: function () { location.search = ''; } }] } : { lines: 10 }));
  }
  document.documentElement.classList.remove('cw-wait');
  document.querySelectorAll('[data-cw-list]').forEach(list);
  dart();
})();
