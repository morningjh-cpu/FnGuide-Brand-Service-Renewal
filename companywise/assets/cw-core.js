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
    if (name === 'rank') return load('rank-' + p.gubun).then(function (d) {
      var t = d.sets[[p.sec, p.sch, p.fin].join('|')], rows = t && t.rows; if (!t) return { total: 0, rows: [], wait: true };  /* wait: 아직 담지 않은 자료 */
      if (t.rows.length < t.all && (p.sort !== 1 || p.dir !== 'desc')) return { total: t.all, page: p.page, size: p.size, rows: [], wait: true, order: true };  /* 앞부분만 담은 조건은 다시 줄 세우면 순위가 틀림 */
      var i = p.sort + 2, m = p.dir === 'asc' ? 1 : -1;  /* 전체를 담은 조건만 정렬. 빈값은 늘 맨 아래 */
      rows = rows.slice().sort(function (a, b) { var x = a[i], y = b[i]; return x == null ? y == null ? 0 : 1 : y == null ? -1 : (x - y) * m; });
      var part = rows.slice((p.page - 1) * p.size, p.page * p.size);
      var top = rows.reduce(function (m, r) { return r[i] > m ? r[i] : m; }, 0);  /* 1위 값: 막대 길이의 기준 */
      return { total: t.all, page: p.page, size: p.size, top: top, rows: part, wait: !part.length && p.page <= Math.ceil(t.all / p.size) };
    });
    if (name === 'calendar') return load(name).then(function (d) {
      var o = {}; Object.keys(d.days).forEach(function (k) { if (k >= p.from && k <= p.to) o[k] = d.days[k]; }); return { days: o };
    });
    return load(name).then(function (d) { return { total: d.rows.length, page: p.page, size: p.size, rows: d.rows.slice((p.page - 1) * p.size, p.page * p.size) }; });
  };
  var qs = new URLSearchParams(location.search), force = qs.get('cw');  /* ?cw=loading · empty · error : 상태 화면 확인용 */
  CW.query = function (name, params) {
    if (force === 'loading') return new Promise(function () {});
    if (force === 'error') return Promise.reject(new Error('forced'));
    if (force === 'empty' && name === 'calendar') { var o = {}; for (var t = new Date(params.from + 'T12:00'), z = new Date(params.to + 'T12:00'); t <= z; t.setDate(t.getDate() + 1)) o[t.getFullYear() + '-' + ('0' + (t.getMonth() + 1)).slice(-2) + '-' + ('0' + t.getDate()).slice(-2)] = { n: 0, up: 0, down: 0, ev: [] }; return Promise.resolve({ days: o }); }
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

  /* 담아 두지 않은 쪽 · 조건: 틀린 숫자를 보이지 않고 이 안내 (사용자 12-23) */
  CW.waiting = function (what, reset) {
    var n = CW.state('empty', { title: '자료 연결 후 표시됩니다.', text: what, actions: reset ? [{ label: '처음 조건으로', click: reset }] : null }); n.classList.add('cw-waiting'); return n;
  };

  /* 쪽 번호: 앞뒤 2쪽과 처음 · 끝 */
  CW.pager = function (nav, page, pages, go) {
    nav.textContent = ''; nav.hidden = pages < 2; if (pages < 2) return;
    function b(t, p, lab, cur) {
      var x = el('button', cur !== undefined ? 'cw-pg' : 'cw-pg-t', t); x.type = 'button'; if (lab) x.setAttribute('aria-label', lab);
      if (cur) x.setAttribute('aria-current', 'page'); x.disabled = p < 1 || p > pages; x.addEventListener('click', function () { if (p !== page) go(p); }); nav.appendChild(x);
    }
    var few = matchMedia('(max-width: 767.98px)').matches;  /* 폰: 번호가 늘 한 줄 */
    nav._again = function () { CW.pager(nav, page, pages, go); };
    b('‹ 이전', page - 1);
    var last = 0;
    for (var i = 1; i <= pages; i++) {
      if (i !== 1 && i !== pages && Math.abs(i - page) > (few ? (page < 3 ? 3 - page : page > pages - 2 ? page - pages + 2 : 0) : page < 3 || page > pages - 2 ? 3 : 2)) continue;
      if (i - last > 1) nav.appendChild(el('span', 'cw-pg-gap', '…'));
      b(String(i), i, i + '쪽', i === page); last = i;
    }
    b('다음 ›', page + 1);
  };

  matchMedia('(max-width: 767.98px)').addEventListener('change', function () { document.querySelectorAll('.cw-pager').forEach(function (n) { if (n._again && !n.hidden) n._again(); }); });

  /* 표 한 개의 상태 바꾸기: 불러오는 중 → 표 · 자료 없음 · 오류. 늦게 온 이전 답은 버림. fill(답) 이 0 을 돌려주면 자료 없음, false 면 그대로 */
  CW.view = function (w) {
    var scr = w.querySelector('.overflow-x-auto'), nav = w.querySelector('[data-cw-pager]'), info = w.querySelector('[data-cw-info]'), seq = 0, st = null;
    function put(node) { if (st) st.remove(); st = node; scr.hidden = !!node; if (node) { scr.after(node); nav.hidden = true; } }
    var v = {
      info: function (t) { info.textContent = t; },
      pager: function (page, pages, go) { CW.pager(nav, page, pages, go); },
      run: function (ask, fill, focus, none) {
        var me = ++seq, t = setTimeout(function () { if (me === seq) { info.textContent = ''; put(CW.state('loading')); } }, 150);
        ask().then(function (r) {
          clearTimeout(t); if (me !== seq) return;
          put(null); var n = fill(r); if (n === false) return;
          if (r.wait) { put(CW.waiting(v.what || '', r.order ? v.back : r.total ? null : none && none.actions[0].click)); nav.hidden = !r.total || !!r.order; n = 1; }
          if (!n) { info.textContent = ''; put(CW.state('empty', none)); }
          if (focus) { info.tabIndex = -1; info.focus({ preventScroll: true }); if (info.getBoundingClientRect().top < 12 + (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0)) info.scrollIntoView({ block: 'start' }); }
          dispatchEvent(new Event('cw-relayout'));
        }).catch(function () {
          clearTimeout(t); if (me !== seq) return;
          info.textContent = ''; put(CW.state('error', { actions: [{ label: '다시 시도', click: function () { v.run(ask, fill, true, none); } }] }));
        });
      }
    };
    return v;
  };

  /* 짧은 알림 */
  CW.keep = function (k, v) {  /* 고른 조건 하나를 주소에 */
    var p = new URLSearchParams(location.search); if (v) p.set(k, v); else p.delete(k);
    try { history.replaceState(history.state, '', location.pathname + (String(p) ? '?' + p : '') + location.hash); } catch (e) { /* 파일로 열어 주소를 못 바꾸는 브라우저 */ }
  };
  CW.toast = function (text) {
    var t = document.querySelector('.cw-toast') || document.body.appendChild(el('div', 'cw-toast')); t.setAttribute('role', 'status');
    t.textContent = text; t.classList.add('on'); clearTimeout(t._t); t._t = setTimeout(function () { t.classList.remove('on'); }, 2200);
  };
  /* 자료를 담지 않은 조건: 고르면 그 조건이 걸리는 묶음을 「자료 연결 후 표시」로 바꾸고, 처음 값으로 돌아오면 되살림.
     묶음 = 같은 카드의 제목 줄 아래, 카드에 표 · 차트가 없으면 뒤따르는 카드 전부, 띠 제목이면 다음 띠 전까지. 개발 때는 여기서 CW.query 를 부름 */
  function demo() {
    var body = document.querySelector('[data-cw-body]'), Q = '.sel select:not([name]):not([data-fs-pick]), [data-demo], [data-group=peer]', reg = [], url = new URLSearchParams(location.search);
    if (!body) return;
    function up(e, p) { while (e.parentNode !== p) e = e.parentNode; return e; }
    function ctrl(e) {
      if (e.matches('[data-group=peer]')) { var c0 = e.querySelector('.num').textContent, h0 = e.innerHTML; return { el: e, get: function () { return e.querySelector('.num').textContent; }, set: function (v) { swap(e, v); }, same: function () { return e.querySelector('.num').textContent === c0; }, text: function () { return e.textContent.trim().replace(/\d{6}.*$/, ''); }, reset: function () { e.innerHTML = h0; } }; }
      if (e.matches('[aria-pressed]')) { var g = e.parentNode, on = function () { return [].filter.call(g.children, function (b) { return b.getAttribute('aria-pressed') === 'true'; })[0]; }, b0 = on(); return { el: g, key: g.dataset.key, get: function () { return [].indexOf.call(g.children, on()); }, set: function (v) { if (g.children[v]) [].forEach.call(g.children, function (b, i) { if (b.hasAttribute('aria-pressed')) b.setAttribute('aria-pressed', i === +v); }); }, same: function () { return on() === b0; }, text: function () { return on().textContent.trim(); }, reset: function () { [].forEach.call(g.children, function (b) { if (b.hasAttribute('aria-pressed')) b.setAttribute('aria-pressed', b === b0); }); } }; }
      var v0 = e.value; return { el: e, get: function () { return e.selectedIndex; }, set: function (v) { if (e.options[v]) e.selectedIndex = v; }, raw: function () { return e.value !== v0; }, same: function () { return e.value === v0 || v0 === '주재무제표' && e.value === 'K-IFRS(연결)'; }, text: function () { return e.selectedOptions[0].text; }, reset: function () { e.value = v0; } };
    }
    body.querySelectorAll(Q).forEach(function (e) {
      if (e.closest('[data-find]') || reg.some(function (r) { return r.ctrls.some(function (c) { return c.el === e.parentNode; }); })) return;
      var sec = e.closest('section'), els = [], head;
      if (sec && [].some.call(sec.querySelectorAll('table,.ch,svg[role=img]'), function (n) { return n.getClientRects().length; })) { head = up(e, e.closest('[data-dir-scope]') || sec); for (var n = head.nextElementSibling; n; n = n.nextElementSibling) els.push(n); }
      else { head = up(e, body); for (var m = head.nextElementSibling; m && (sec || !m.querySelector(Q)); m = m.nextElementSibling) els.push(m); }
      if (!els.length) return;
      var r = reg.filter(function (x) { return x.els[0] === els[0]; })[0]; if (!r) reg.push(r = { head: head, els: els, ctrls: [], note: null });
      r.ctrls.push(ctrl(e));
    });
    function draw(r) {
      var ch = r.ctrls.filter(function (c) { return !c.same(); }), off = ch.length > 0, sub = r.head.querySelector('h2 > span + span');
      r.els.forEach(function (n) { n.classList.toggle('cw-off', off); }); if (sub) sub.classList.toggle('cw-off', off);
      if (r.note) r.note.remove(); r.note = null;
      if (off) {
        var ex = [].map.call(r.head.querySelectorAll('.seg'), function (g) { return r.ctrls.some(function (c) { return c.el === g; }) ? null : g.querySelector('[aria-pressed=true]'); }).filter(Boolean);  /* 함께 걸린 다른 단추(항목 · 방향)도 안내에 */
        r.note = CW.waiting(ch.map(function (c) { return c.text(); }).concat(ex.map(function (b) { return b.textContent.trim(); })).join(' · '), function () { r.ctrls.forEach(function (c) { c.reset(); }); r.head.querySelectorAll('.seg[data-key]').forEach(function (g) { if (g._b0 && g._b0.getAttribute('aria-pressed') !== 'true') g._b0.click(); }); draw(r); keep(); }); r.els[0].before(r.note);
      }
      dispatchEvent(new Event('cw-relayout'));
    }
    /* 고른 조건을 주소에 남겨 새로 고쳐도 그대로. data-key 가 있는 묶음은 site.js 가 맡음 */
    var all = []; reg.forEach(function (r) { r.ctrls.forEach(function (c) { if (!c.key) { c.k = 'c' + (all.length + 1); all.push(c); } }); });
    function keep() {
      var p = new URLSearchParams(location.search); all.forEach(function (c) { if (c.raw ? c.raw() : !c.same()) p.set(c.k, c.get()); else p.delete(c.k); });
      try { history.replaceState(history.state, '', location.pathname + (String(p) ? '?' + p : '') + location.hash); } catch (e) { /* 파일로 열어 주소를 못 바꾸는 브라우저 */ }
    }
    function swap(btn, code) {  /* 경쟁사 비교 종목 바꾸기 */
      var k = window.CW_STOCKS.filter(function (s) { return s[1] === code; })[0]; if (!k) return;
      [].forEach.call(btn.childNodes, function (n) { if (n.nodeType === 3 && n.textContent.trim()) n.textContent = k[0]; }); btn.querySelector('.num').textContent = k[1]; btn.setAttribute('aria-label', k[0] + ' 비교 종목 바꾸기 열기');
    }
    function hit(el) { reg.forEach(function (r) { if (r.ctrls.some(function (c) { return c.el === el; })) draw(r); }); keep(); }
    all.forEach(function (c) { var v = url.get(c.k); if (v != null && /^\d{1,6}$/.test(v)) c.set(v); }); reg.forEach(function (r) { if (r.ctrls.some(function (c) { return !c.same(); })) draw(r); });
    document.addEventListener('click', function (e) { var g = e.target.closest('.seg [aria-pressed]'); if (g) setTimeout(function () { reg.forEach(function (r) { if (r.note && r.head.contains(g)) draw(r); }); }, 0); });
    document.addEventListener('click', function (e) {
      if (e.target.closest('[data-cw-excel]')) { CW.toast('엑셀 파일을 내려받습니다.'); return; }
      var b = e.target.closest('[aria-pressed]'), g = b && b.parentNode; if (!b || !g.querySelector(':scope > [data-demo]') || b.getAttribute('aria-pressed') === 'true') return;
      [].forEach.call(g.children, function (o) { if (o.hasAttribute('aria-pressed')) o.setAttribute('aria-pressed', o === b); }); hit(g);
    });
    document.addEventListener('change', function (e) {
      if (e.target.closest('[data-find], [data-nav-head]')) return; hit(e.target);
    });
    document.querySelectorAll('[id^=peer-] [data-ac]').forEach(function (i) {  /* 경쟁사 비교 종목 바꾸기 */
      i.addEventListener('ac-pick', function () {
        var box = i.closest('[id^=peer-]'), btn = document.querySelector('[data-toggle="' + box.id + '"]'), k = window.CW_STOCKS.filter(function (s) { return s[0] === i.value; })[0]; if (!k) return;
        swap(btn, k[1]); i.value = ''; btn._set(false); btn.setAttribute('aria-label', k[0] + ' 비교 종목 바꾸기 열기'); hit(btn);
      });
    });
  }

  /* 목록: <div data-cw-list="자료 이름" data-size="20"> 안의 표 첫 줄 모양(칸 class)을 본떠 줄을 그림 */
  function list(w) {
    var name = w.dataset.cwList, size = +w.dataset.size || 20, tb = w.querySelector('tbody'), tpl = tb.rows[0].cloneNode(true), signed = (w.dataset.signed || '').split(',').filter(Boolean).map(Number), negs = (w.dataset.neg || '').split(',').filter(Boolean).map(Number), view = CW.view(w);
    function cell(td, v, i) {
      td.textContent = '';
      var s = v == null || String(v).trim() === '' ? '—' : String(v), n = parseFloat(s.replace(/[^0-9.\-−]/g, '').replace('−', '-'));
      var sp = el('span', 'num' + (negs.indexOf(i) > -1 && n < 0 ? ' text-neg' : s === '—' ? ' text-ink-3' : ''), signed.indexOf(i) > -1 && n ? (n > 0 ? '+' : '−') + s.replace(/^[+\-−]/, '') : s.replace(/^-(?=\d)/, '−'));
      td.appendChild(sp);
    }
    function go(page, focus) {
      view.run(function () { return CW.query(name, { page: page, size: size }); }, function (r) {
        var pages = Math.ceil(r.total / size) || 1;
        view.info('총 ' + r.total.toLocaleString() + (w.dataset.unit || '건') + (pages > 1 ? ' · ' + page + ' / ' + pages + '쪽' : ''));
        tb.textContent = ''; r.rows.forEach(function (row) { var tr = tpl.cloneNode(true); [].forEach.call(tr.cells, function (td, i) { cell(td, row[i], i); }); tb.appendChild(tr); });
        view.pager(page, pages, function (p) { go(p, true); });
        return r.total;
      }, focus);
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
    if (hit && hit[3]) { location.replace(hit[3]); return true; }  /* ETF · ETN 은 종목마다 자기 쪽 */
    var tab = document.querySelector('.co-bar a[aria-current]'), what = tab ? tab.textContent.trim() : 'ETF/ETN', known = !!nm, co = tab && !document.querySelector('[href="c-a-etn.html"]');  /* co = 기업모니터 탭 */
    var hero = el('section', 'cw-hero'), in_ = el('div', 'cw-hero-in'), h1 = el('h1', '', nm || '종목을 찾을 수 없습니다'); hero.appendChild(in_); in_.appendChild(h1);
    if (code) h1.appendChild(el('span', 'num', code));
    main.querySelectorAll('[data-co-phone],[data-co-full],[data-co-mini],[data-co-toggle],[data-co-stick]').forEach(function (n) { n.remove(); });
    main.insertBefore(hero, main.firstChild);
    if (co) document.querySelectorAll('.co-bar nav a').forEach(function (a) { a.href = a.getAttribute('href').split('?')[0] + location.search; });
    document.title = (nm || code) + ' - ' + what + (co ? ' - 기업모니터' : '') + ' | CompanyWise';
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
  if (!gone && force && document.querySelector('[data-cw-body]') && !document.querySelector('[data-cw-list],[data-cw-rank],[data-cw-cal],[data-dart]')) {
    var b = document.querySelector('[data-cw-body]'); b.textContent = '';
    b.appendChild(CW.state(force, force === 'error' ? { actions: [{ label: '다시 시도', click: function () { location.search = ''; } }] } : { lines: 10 }));
  }
  document.documentElement.classList.remove('cw-wait');
  if (!gone) demo();
  document.querySelectorAll('[data-cw-list]').forEach(list);
  dart();
})();
