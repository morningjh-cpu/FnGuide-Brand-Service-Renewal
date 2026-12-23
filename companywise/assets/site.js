/* 종목 자동완성 — 와이즈리포트 DS searchbar-keyword-new(compact-stock) 모양 (사용자 12-13) */
document.querySelectorAll('[data-ac]').forEach(function (inp) {
  var box = document.getElementById(inp.getAttribute('aria-controls')), cur = -1, head = !!inp.closest('form[role=search]');  /* head = 맨 위 종목 검색 */
  function esc(t) { return t.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function hi(name, q) { var i = name.toLowerCase().indexOf(q.toLowerCase()); return i < 0 ? esc(name) : esc(name.slice(0, i)) + '<b>' + esc(name.slice(i, i + q.length)) + '</b>' + esc(name.slice(i + q.length)); }
  function close() { box.hidden = true; inp.setAttribute('aria-expanded', 'false'); inp.removeAttribute('aria-activedescendant'); cur = -1; }
  function mark(k) { var rs = box.querySelectorAll('.rw'); rs.forEach(function (r, i) { r.classList.toggle('is-hover', i === k); r.setAttribute('aria-selected', i === k); }); cur = k; }
  var src = inp.dataset.ac === 'etf' ? window.CW_ETFS : inp.dataset.ac === 'agm' ? [].map.call(document.querySelectorAll('tr[data-q]'), function (r) { var k = r.dataset.q.indexOf(' '); return [r.dataset.q.slice(k + 1), r.dataset.q.slice(0, k)]; }) : head ? window.CW_STOCKS.concat(window.CW_ETFS.map(function (e) { return [e[0], e[1], 'ETF']; })) : window.CW_STOCKS;  /* 주주총회: 표에 있는 기업만 추천 */
  function pick(v) {
    inp.value = v; close(); inp.dispatchEvent(new CustomEvent('ac-pick')); if (!head) return;
    var e = window.CW_ETFS.filter(function (x) { return x[0] === v; })[0], k = e || window.CW_STOCKS.filter(function (x) { return x[0] === v; })[0]; if (!k) return;
    var own = e ? window.CW_ETFS[0][1] : '005930';  /* 기업은 보던 탭을 유지한 채 종목만 바꿈 */
    var page = e ? 'c-a-etf.html' : document.documentElement.dataset.own === '005930' ? location.pathname.split('/').pop() : 'c-a.html';
    location.href = page + (k[1] === own ? '' : '?cmp_cd=' + k[1]);
  }
  function draw() {
    var q = inp.value.trim(); inp.removeAttribute('aria-activedescendant'); box.scrollTop = 0;
    if (!q) { close(); return; }
    var list = (src || []).filter(function (s) { return s[0].toLowerCase().indexOf(q.toLowerCase()) > -1 || s[1].indexOf(q) > -1; }).slice(0, 8);
    box.innerHTML = list.length ? list.map(function (s, i) { return '<div class="rw" role="option" id="' + box.id + '-' + i + '" data-name="' + esc(s[0]) + '"><span class="k">' + hi(s[0], q) + '</span><span class="cd">' + (s[1].indexOf(q) > -1 ? '<b>' + esc(s[1]) + '</b>' : esc(s[1])) + (s[2] ? ' · ' + esc(s[2]) : '') + '</span></div>'; }).join('')
      : '<div class="no"><b>일치하는 검색 결과가 없어요.</b><span>' + '입력한 검색어를 확인해 주세요.' + '</span></div>';
    box.hidden = false; inp.setAttribute('aria-expanded', 'true'); cur = -1;
    box.querySelectorAll('.rw').forEach(function (r, i) {
      r.addEventListener('mousedown', function (e) { e.preventDefault(); pick(r.dataset.name); });
      r.addEventListener('mouseenter', function () { mark(i); });
    });
  }
  inp.addEventListener('input', draw);
  inp.addEventListener('focus', draw);
  inp.addEventListener('blur', function () { setTimeout(close, 100); });
  inp.addEventListener('keydown', function (e) {
    var rs = box.querySelectorAll('.rw'); if (e.key === 'Escape') { if (!box.hidden) { e.preventDefault(); e.stopPropagation(); close(); } return; }  /* 첫 Esc 는 추천만 닫음 (12-22) */
    if (box.hidden || !rs.length || e.isComposing) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      mark(e.key === 'ArrowDown' ? (cur + 1) % rs.length : (cur <= 0 ? rs.length : cur) - 1);
      inp.setAttribute('aria-activedescendant', rs[cur].id);
      rs[cur].scrollIntoView({block: 'nearest'});
    }
    else if (e.key === 'Enter' && (cur > -1 || head && rs.length === 1)) { e.preventDefault(); pick(rs[Math.max(cur, 0)].dataset.name); }
    else if (e.key === 'Enter') close();
  });
});
/* 기업 요약 접기·펴기 (사용자 12-15): 상태는 브라우저에 기억해 탭을 옮겨도 그대로.
   모션: 3가지(A 차례로 · B 동시에 · C 단계별) 중 A+C 를 섞어 하나로 (사용자 12-15), 기록 plan/phase-3/05
   서브메뉴는 가운데로 옮겨 갈 때 미끄러지듯 이동. 움직임 줄이기 설정이면 바로 바뀜. 끝난 움직임은 모두 지움(높이를 px 로 붙잡아 두지 않게) */
(function () {
  var bs = [].slice.call(document.querySelectorAll('[data-co-toggle]')); if (!bs.length) return;
  var hb = document.querySelector('.co-btn-hero'), bb = document.querySelector('.co-btn-bar');  /* 판 안 단추(펼침) · 줄 단추(접힘) */
  var root = document.documentElement, hero = document.querySelector('[data-co-full]'), mini = document.querySelector('[data-co-mini]');  /* mini 없음 = 위 메뉴 쪽(남색 띠만 접힘) */
  var nav = document.querySelector('.co-bar > nav'), busy = false, eb = document.querySelector('.co-bar-empty');
  /* 서브메뉴 없는 빈 줄: 펼침 땐 8px, 접힘·움직이는 동안엔 단추 높이(co-bar-open). 높이 바뀜을 부드럽게 (사용자 12-15) */
  async function barOpen(on) { var h0 = eb ? eb.offsetHeight : 0; root.classList.toggle('co-bar-open', on); if (!eb) return; var h1 = eb.offsetHeight; if (h0 === h1) return; var g = an(eb, [{ height: h0 + 'px' }, { height: h1 + 'px' }], 220); await done([g]); g.cancel(); }
  var EASE = 'cubic-bezier(.2,0,0,1)', EASE_IN = 'cubic-bezier(.4,0,1,1)';
  function sync() { bs.forEach(function (x) { x.setAttribute('aria-expanded', !root.classList.contains('co-min')); }); }
  /* 단추 옮겨 가기: from 자리에서 to 자리로 날아감. 도착한 단추만 보이게(co-fly-*) */
  async function fly(from, to, cls) {
    if (!from || !to) return;
    var r1 = from.getBoundingClientRect(); root.classList.add(cls);
    var r2 = to.getBoundingClientRect();
    var a = an(to, [{ transform: 'translate(' + (r1.right - r2.right) + 'px,' + (r1.top - r2.top) + 'px)' }, { transform: 'none' }], 420, { easing: 'cubic-bezier(.3,0,.2,1)' });
    await done([a]); return a;
  }
  function setMin(min) {
    var x0 = nav.getBoundingClientRect().left;
    root.classList.toggle('co-min', min); sync();
    try { localStorage.setItem('cw-co-min', min ? '1' : '0'); } catch (e) {}
    var dx = x0 - nav.getBoundingClientRect().left;  /* 서브메뉴 자리 옮김: 옛 자리에서 미끄러져 옴 */
    if (dx) nav.animate([{ transform: 'translateX(' + dx + 'px)' }, { transform: 'none' }], { duration: 420, easing: EASE });
  }
  function an(el, kf, ms, o) { var a = el.animate(kf, Object.assign({ duration: ms, easing: EASE, fill: 'both' }, o || {})); return a; }
  function done(list) { return Promise.all(list.map(function (a) { return a.finished; })); }
  function clear(list) { list.forEach(function (a) { a.cancel(); }); }
  function box(el) { return { h: el.offsetHeight, pt: getComputedStyle(el).paddingTop }; }
  var shut = function (k) { return { height: '0px', paddingTop: '0px', opacity: 0 }; };
  var open = function (k) { return { height: k.h + 'px', paddingTop: k.pt, opacity: 1 }; };
  function clip(on) { [hero, mini].forEach(function (el) { if (el) el.style.overflow = on ? 'hidden' : ''; }); }
  function heroCols() { return [].slice.call(hero.firstElementChild.children); }

  /* A+C 섞음 (사용자 12-15): 남색 판은 C(안의 세 칸이 차례로 위로 사라짐 → 판 접힘), 새 요약 카드는 A(통째로 살짝 내려오며 나타남). 펼 땐 거꾸로 */
  async function run(toMin) {
    if (toMin) {
      await barOpen(true);  /* ⓪ 빈 줄이 먼저 늘어남 */
      var f1 = await fly(hb, bb, 'co-fly-dn');  /* ① 판 안 단추가 서브메뉴 줄로 내려옴 */
      var cols = heroCols().map(function (el, i) { return an(el, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-12px)' }], 200, { delay: i * 60, easing: 'cubic-bezier(.4,0,.2,1)' }); });
      await done(cols);
      var k = box(hero), a1 = an(hero, [open(k), shut(k)], 280, { easing: 'cubic-bezier(.4,0,.2,1)' });
      await done([a1]); setMin(true); clear(cols.concat([a1])); if (f1) f1.cancel(); root.classList.remove('co-fly-dn', 'co-bar-open');
      if (!mini) return;
      var m = box(mini), a2 = an(mini, [Object.assign(shut(m), { transform: 'translateY(-10px)' }), Object.assign(open(m), { transform: 'none' })], 340); await done([a2]); clear([a2]);
    } else {
      root.classList.add('co-fly-up', 'co-bar-open');  /* 펼칠 땐 줄 단추가 판이 다 펼쳐질 때까지 있다가 ⑤ 판 안 자리로 올라감 */
      if (mini) { var m2 = box(mini), a3 = an(mini, [Object.assign(open(m2), { transform: 'none' }), Object.assign(shut(m2), { transform: 'translateY(-10px)' })], 260, { easing: 'cubic-bezier(.4,0,.2,1)' });
      await done([a3]); setMin(false); clear([a3]); } else setMin(false);
      var hc = heroCols(), hidden = hc.map(function (el) { return an(el, [{ opacity: 0 }, { opacity: 0 }], 1); });
      var k2 = box(hero), a4 = an(hero, [shut(k2), open(k2)], 320); await done([a4]);
      clear(hidden.concat([a4]));
      var c2 = hc.map(function (el, i) { return an(el, [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], 300, { delay: i * 70 }); });
      await done(c2); clear(c2);
      root.classList.remove('co-fly-up');
      var f2 = await fly(bb, hb, 'co-fly-none'); if (f2) f2.cancel(); root.classList.remove('co-fly-none');
      await barOpen(false);  /* ⑥ 빈 줄이 8px로 줄어듦 */
    }
  }
  sync();
  function focusNow() { var t = root.classList.contains('co-min') ? bb : hb; if (t) t.focus({ preventScroll: true }); }  /* 누른 단추가 숨으니 보이는 단추로 */
  bs.forEach(function (b) { b.addEventListener('click', async function () {
    if (busy) return;
    var toMin = !root.classList.contains('co-min');
    if (!hero || !nav || !Element.prototype.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) { setMin(toMin); focusNow(); return; }
    busy = true; clip(true);
    try { await run(toMin); } catch (e) { root.classList.remove('co-fly-dn', 'co-fly-up', 'co-fly-none', 'co-bar-open'); setMin(toMin); }
    clip(false); busy = false; focusNow();
  }); });
})();
/* 서브메뉴 현재 위치 밑줄이 미끄러져 옮겨 감 (사용자 12-15 「누를 때마다 흔들려 불편」): 누르면 밑줄이 그 메뉴로 0.22초 옮겨 간 뒤 페이지 이동.
   새 페이지는 밑줄이 이미 제자리. 밑줄 하나(.tab-ink)를 서브메뉴 안에 두고, 준비되면 탭마다 있던 밑줄(::after)을 숨김(ink-on) */
(function () {
  var nav = document.querySelector('.co-bar > nav'); if (!nav) return;
  var cur = nav.querySelector('.tab[aria-current="page"]'); if (!cur) return;
  var ink = document.createElement('span'); ink.className = 'tab-ink'; ink.setAttribute('aria-hidden', 'true'); nav.appendChild(ink);
  function place(t) { ink.style.transform = 'translateX(' + (t.offsetLeft + 12) + 'px)'; ink.style.width = (t.offsetWidth - 24) + 'px'; }
  place(cur); nav.classList.add('ink-on');
  addEventListener('resize', function () { place(cur); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { place(cur); });
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  nav.addEventListener('click', function (e) {
    var a = e.target.closest('a.tab'); if (!a || a === cur) return;
    var href = a.getAttribute('href');
    if (!href || href === '#' || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;  /* 새 창 열기 등은 그대로 */
    e.preventDefault();
    cur.removeAttribute('aria-current'); a.setAttribute('aria-current', 'page'); cur = a;
    if (calm) { location.href = href; return; }
    ink.classList.add('moving'); place(a);
    setTimeout(function () { location.href = href; }, 230);
  });
})();
/* 표 정렬 · 더 보기 (4차 개선: 타입별 비교·빈값 하단·쪽넘김/검색 연동) */
document.querySelectorAll('table[data-sortable]').forEach(function (t) {
  var ths = [].slice.call(t.querySelectorAll('th[data-sort]'));
  var more = (t.closest('.overflow-x-auto') || t).nextElementSibling; if (more && !more.hasAttribute('data-more-btn')) more = null;
  var top = [].filter.call(t.tBodies[0].rows, function (r) { return !r.hasAttribute('data-more'); }).length;  /* 접혀 있을 때 보이는 줄 수 */
  var origRows = [].slice.call(t.tBodies[0].rows);
  var initTh = ths.find(function (th) { return th.hasAttribute('aria-sort'); });
  var initDir = initTh ? initTh.getAttribute('aria-sort') : null;
  var sub = t.closest('section') && t.closest('section').querySelector('[data-sort-sub]');
  function updateSub(th, dir) {
    if (!sub || !th || !th.dataset.label) return;
    var lb = th.dataset.label, tp = th.dataset.sort;
    var suf = tp === 'date' ? (dir === 'descending' ? '최신순' : '오래된순') : tp === 'grade' ? (dir === 'descending' ? '도입 우선' : '미도입 우선') : lb === '종목코드' ? (dir === 'ascending' ? '오름차순' : '내림차순') : (dir === 'ascending' ? '가나다순' : '역순');
    sub.textContent = lb + ' ' + suf;
  }
  function applySort(th, dir) {
    var idx = Array.prototype.indexOf.call(th.parentNode.children, th);
    var tp = th.dataset.sort || 'text';
    ths.forEach(function (o) { o.removeAttribute('aria-sort'); });
    th.setAttribute('aria-sort', dir);
    var rows = Array.prototype.slice.call(t.tBodies[0].rows);
    rows.sort(function (a, b) {
      var x = (a.cells[idx].dataset.v != null ? a.cells[idx].dataset.v : a.cells[idx].textContent).trim();
      var y = (b.cells[idx].dataset.v != null ? b.cells[idx].dataset.v : b.cells[idx].textContent).trim();
      var ex = !x || x === '—', ey = !y || y === '—';
      if (ex && ey) return 0; if (ex) return 1; if (ey) return -1;  /* 빈값은 늘 맨 아래 */
      var c = 0;
      if (tp === 'num' || tp === 'grade') {
        var nx = parseFloat(x), ny = parseFloat(y);
        c = (!isNaN(nx) && !isNaN(ny)) ? nx - ny : x.localeCompare(y, 'ko');
      } else if (tp === 'date') {
        c = x < y ? -1 : x > y ? 1 : 0;
      } else {
        c = x.localeCompare(y, 'ko');
      }
      return dir === 'ascending' ? c : -c;
    });
    var paged = t.closest('[data-paged]');
    var filtering = !!(paged && paged.dataset.filtering === '1');
    rows.forEach(function (r, i) {
      t.tBodies[0].appendChild(r);
      if (r.hasAttribute('data-pg')) r.dataset.pg = String(Math.floor(i / 20) + 1);
      if (more) { r.toggleAttribute('data-more', i >= top); r.hidden = i >= top && more.getAttribute('aria-expanded') !== 'true'; }
    });
    if (paged && !filtering && paged._show) paged._show(1);
    updateSub(th, dir);
    var px = t.closest('section') && t.closest('section').querySelector('[data-sort-proxy]');
    if (px) {
      var pIdx = +px.dataset.sortProxy, on = (idx === pIdx);
      px.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (on) px.dataset.dir = dir; else delete px.dataset.dir;
    }
  }
  t._resetSort = function () {
    ths.forEach(function (o) { o.removeAttribute('aria-sort'); });
    if (initTh && initDir) initTh.setAttribute('aria-sort', initDir);
    origRows.forEach(function (r, i) { t.tBodies[0].appendChild(r); if (r.hasAttribute('data-pg')) r.dataset.pg = String(Math.floor(i / 20) + 1); });
    if (sub) sub.textContent = sub.dataset.sortSub || '';
    var px = t.closest('section') && t.closest('section').querySelector('[data-sort-proxy]');
    if (px) { px.setAttribute('aria-pressed', 'false'); delete px.dataset.dir; }
  };
  var proxy = t.closest('section') && t.closest('section').querySelector('[data-sort-proxy]');
  if (proxy) {
    proxy.addEventListener('click', function () {
      var targetTh = t.tHead.rows[0].cells[+proxy.dataset.sortProxy];
      if (!targetTh) return;
      var cur = targetTh.getAttribute('aria-sort');
      var dir = cur ? (cur === 'descending' ? 'ascending' : 'descending') : (targetTh.dataset.dir0 || 'ascending');
      applySort(targetTh, dir);
    });
  }
  ths.forEach(function (th) {
    function go() {
      var cur = th.getAttribute('aria-sort');
      var dir = cur ? (cur === 'descending' ? 'ascending' : 'descending') : (th.dataset.dir0 || 'descending');
      applySort(th, dir);
    }
    th.addEventListener('click', go);
    th.addEventListener('keydown', function (e) { if (e.target === th && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); go(); } });
  });
});
document.querySelectorAll('[data-more-bar]').forEach(function (w) {  // 긴 목록(50줄 넘음): 30줄씩 · 모두 · 접기
  var rs = w.previousElementSibling.querySelectorAll('tbody tr'), min = +w.querySelector('[data-more-n]').textContent.split(' ')[0];
  var q = function (k) { return w.querySelector('[data-more-' + k + ']'); };
  function go(n) {
    n = Math.min(n, rs.length); rs.forEach(function (r, i) { r.hidden = i >= n; });
    q('n').textContent = n + ' / ' + rs.length + q('n').dataset.u; w.dataset.n = n;
    q('step').hidden = n === rs.length; q('all').hidden = rs.length - n <= 30; q('less').hidden = n <= min;
    q('step').textContent = Math.min(30, rs.length - n) + q('n').dataset.u + ' 더 보기';
  }
  go(min);
  q('step').addEventListener('click', function () { go(+w.dataset.n + 30); if (this.hidden) q('less').focus(); });
  q('all').addEventListener('click', function () { go(rs.length); q('less').focus({ preventScroll: true }); });
  q('less').addEventListener('click', function () { go(min); w.closest('section').scrollIntoView({ block: 'start' }); q('step').focus({ preventScroll: true }); });
});
document.querySelectorAll('[data-more-btn]').forEach(function (b, i) {
  var t = b.previousElementSibling.querySelector('table');
  if (!t.id) t.id = 'more-table-' + i;
  b.setAttribute('aria-controls', t.id);
  b.addEventListener('click', function () {
    var open = b.getAttribute('aria-expanded') === 'true';
    t.querySelectorAll('tr[data-more]').forEach(function (r) { r.hidden = open; });
    b.setAttribute('aria-expanded', !open);
    b.textContent = open ? (b.dataset.label || '21곳 모두 보기') : '접기';
    if (open && t.getBoundingClientRect().top < 0) t.scrollIntoView({block: 'start'});
  });
});

document.querySelectorAll('[data-est-toggle]').forEach(function (b) {  // 컨센서스 보기: (E) 칸 열고 닫기 — 같은 쪽의 모든 표
  b.addEventListener('click', function () {
    var on = b.getAttribute('aria-pressed') !== 'true';
    document.documentElement.classList.toggle('show-est', on);
    document.querySelectorAll('[data-est-toggle]').forEach(function (o) { o.setAttribute('aria-pressed', on); });
    document.querySelectorAll('[data-fs-pick][data-est]').forEach(function (p) { p.selectedIndex = +(on ? p.dataset.est : p.dataset.dfl); p.dispatchEvent(new Event('change')); });  /* 폰: 켜면 (E) 가 든 두 기간으로 */
    dispatchEvent(new Event('cw-relayout'));
  });
});
/* Financial Summary 연간·분기 */
document.querySelectorAll('[data-ta-dim]').forEach(function (b) {  // 턴어라운드: 세 묶음 고른 값의 짝 표
  b.addEventListener('click', function () {
    b.parentNode.querySelectorAll('[data-ta-dim]').forEach(function (o) { o.setAttribute('aria-pressed', o === b); });
    var v = function (d) { return document.querySelector('[data-ta-dim="' + d + '"][aria-pressed="true"]').dataset.v; };
    var key = v('a') + '-' + v('b') + '-' + v('q');
    document.querySelectorAll('[data-ta]').forEach(function (p) { p.hidden = p.dataset.ta !== key; });
  });
});
document.querySelectorAll('[data-opt]').forEach(function (li) {  // 고르기 상자 목록
  li.addEventListener('click', function () {
    var ul = li.parentNode, btn = document.querySelector('[data-toggle="' + ul.id + '"]');
    ul.querySelectorAll('[data-opt]').forEach(function (o) { o.setAttribute('aria-selected', o === li); });
    btn.querySelector('[data-val]').textContent = li.textContent; btn._set(false); btn.focus();
  });
  li.addEventListener('keydown', function (e) {  // 키보드: 위아래 · 처음 · 끝 · 고르기
    var o = [].slice.call(li.parentNode.querySelectorAll('[data-opt]')), i = o.indexOf(li), n = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: o.length - 1 }[e.key];
    if (n !== undefined) { e.preventDefault(); o[(n + o.length) % o.length].focus(); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); li.click(); }
    else if (e.key === 'Tab') document.querySelector('[data-toggle="' + li.parentNode.id + '"]')._set(false);
  });
});
document.querySelectorAll('[data-group="dd"]').forEach(function (b) {  // 고르기 상자를 키보드로 열면 고른 줄로
  var box = document.getElementById(b.dataset.toggle);
  function into() { var o = box.querySelector('[data-opt][aria-selected="true"]') || box.querySelector('[data-opt]'); if (o) o.focus(); }
  b.addEventListener('keydown', function (e) { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); b._set(true); into(); } });
  b.addEventListener('click', function (e) { if (e.detail === 0) setTimeout(function () { if (!box.hidden) into(); }, 0); });
});
document.addEventListener('click', function (e) {  // 갈 곳이 없는 링크(옛 시안 a · b): 화면이 맨 위로 튀지 않게
  var a = e.target.closest('a[href="#"]'); if (a) e.preventDefault();
});
document.querySelectorAll('.sel select').forEach(function (sel) {
  if (sel.querySelectorAll('option:enabled').length === 1) {
    sel.disabled = true; sel.title = '현재 조건만 볼 수 있습니다';
  }
});
document.querySelectorAll('[data-paged]').forEach(function (w) {  // 쪽 넘김: 담아 둔 자료 안에서 + 주주총회 검색
  var rows = [].slice.call(w.querySelectorAll('tr[data-pg]')), nav = w.querySelector('[data-pager]'), info = w.querySelector('[data-pinfo]'), next = w.querySelector('[data-page-next]'), prev = w.querySelector('[data-page-prev]');
  var bs = nav ? [].slice.call(nav.querySelectorAll('[data-page]')) : [], cur = 1;
  function show(p) {
    cur = p; rows = [].slice.call(w.querySelectorAll('tr[data-pg]'));
    rows.forEach(function (r) { r.hidden = +r.dataset.pg !== p; });
    bs.forEach(function (b) { if (+b.dataset.page === p) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    if (next) next.disabled = p >= bs.length; if (prev) prev.disabled = p < 2;
    if (info) info.textContent = info.dataset.pinfo.replace('#', p);
  }
  w._show = show;
  function top() {
    var target = info || w.querySelector('table');
    target.tabIndex = -1;
    target.focus({preventScroll: true});
    if (target.getBoundingClientRect().top < 12) target.scrollIntoView({block: 'start'});
  }
  bs.forEach(function (b) { b.addEventListener('click', function () { show(+b.dataset.page); top(); }); });
  if (next) { next.disabled = bs.length < 2; next.addEventListener('click', function () { if (cur < bs.length) { show(cur + 1); top(); } }); }
  if (prev) prev.addEventListener('click', function () { if (cur > 1) { show(cur - 1); top(); } });
  var f = w.querySelector('[data-find]'); if (!f) return;
  var inp = f.querySelector('input[type=search]'), ds = f.querySelectorAll('input[type=date]'), none = w.querySelector('[data-none]'), d0 = [ds[0].value, ds[1].value];
  inp.addEventListener('ac-pick', find);
  function find() {
    var q = inp.value.trim().toLowerCase(), a = ds[0].value, b = ds[1].value, n = 0, bad = a && b && a > b;
    none.textContent = bad ? '시작일이 종료일보다 늦습니다. 날짜를 확인해 주세요.' : '조건에 맞는 주주총회 일정이 없습니다.';
    if (!q && a === d0[0] && b === d0[1]) { w.dataset.filtering = '0'; none.hidden = true; nav.hidden = false; show(1); return; }
    w.dataset.filtering = '1';
    rows.forEach(function (r) { var ok = r.dataset.q.toLowerCase().indexOf(q) > -1 && (!a || r.dataset.d >= a) && (!b || r.dataset.d <= b); r.hidden = !ok; if (ok) n++; });
    nav.hidden = true; none.hidden = n > 0; info.textContent = bad ? '날짜 확인 필요' : '조회 결과 ' + n + '건';
  }
  f.querySelector('[data-find-btn]').addEventListener('click', find);
  f.querySelector('[data-find-reset]').addEventListener('click', function () {
    var tbl = w.querySelector('table[data-sortable]'); if (tbl && tbl._resetSort) tbl._resetSort();
    inp.value = ''; ds[0].value = d0[0]; ds[1].value = d0[1]; find();
  });
  inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') setTimeout(find, 0); });
  inp.addEventListener('input', function () { if (!inp.value) find(); });  /* 글자를 지우면 목록도 되돌림 */
});
(function () {  // 캘린더: 기업명을 누르면 실적 내용 판 (폰 · 키보드에서도)
  var d = document.querySelector('[data-cal-dlg]'); if (!d) return;
  var ev = JSON.parse(document.getElementById('cal-ev').textContent);
  function el(t, c, x) { var n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; }
  function val(v) { return v || '—'; }
  function show(e, tone) {
    d.querySelector('h2').textContent = e[0];
    d.querySelector('[data-k=sub]').textContent = e[1] + ' · ' + e[2] + ' · 단위 억원, %';
    d.querySelector('[data-k=op]').textContent = val(e[3]); d.querySelector('[data-k=tp]').textContent = val(e[4]);
    var box = d.querySelector('[data-k=tb]'); box.textContent = '';
    e[5].forEach(function (g) {
      var t = el('table', 'tbl w-full mt-4'), h = t.createTHead().insertRow(), b = t.createTBody();
      t.setAttribute('aria-label', e[0] + ' 실적 (' + g[0] + ')');
      [g[0], '컨센서스', '잠정치', '괴리율 %'].forEach(function (x, i) { var c = el('th', i ? 'r' : '', x); c.scope = 'col'; h.appendChild(c); });
      g[1].forEach(function (r) {
        var tr = b.insertRow(), n = el('th', '', r[0]); n.scope = 'row'; tr.appendChild(n);
        r.slice(1).forEach(function (v, i) { var gap = i === 2 && v; tr.appendChild(el('td', 'r num' + (gap ? (v.charAt(0) === '−' ? ' text-down' : parseFloat(v) > 0 ? ' text-up' : '') : ''), /Yo|Qo/.test(r[0]) && i === 2 ? '' : val(v))); });
      });
      box.appendChild(t);
    });
    if (!e[5].some(function (g) { return g[1].some(function (r) { return r.slice(1).some(Boolean); }); })) { box.textContent = ''; box.appendChild(el('p', 'mt-4 rounded-lg bg-surface px-3 py-4 text-[14px] text-ink-2 text-center', '아직 등록된 컨센서스와 잠정치가 없습니다.')); }
    else box.appendChild(el('p', 'note mt-3', tone ? '달력의 색은 순이익 괴리율 기준(영업이익과 방향이 다를 수 있음)' : '순이익을 비교할 자료가 없어 달력에서 회색으로 보임'));
    d.showModal();
  }
  document.querySelectorAll('[data-cal-ev]').forEach(function (b) { b.addEventListener('click', function () { show(ev[+b.dataset.calEv], !b.closest('.text-ink-2')); }); });
  d.addEventListener('click', function (e) { if (e.target === d || e.target.closest('[data-cal-close]')) d.close(); });
})();
document.querySelectorAll('[data-cal-more]').forEach(function (b) {  // 캘린더: 그날 나머지 기업 펼치기
  b.addEventListener('click', function () {
    var open = b.getAttribute('aria-expanded') !== 'true';
    var list = b.closest('ul'), extra = list.querySelectorAll('[data-cal-x]');
    extra.forEach(function (l) { l.hidden = !open; });
    b.setAttribute('aria-expanded', open); b.textContent = open ? '접기' : b.dataset.calMore;
    b.setAttribute('aria-label', b.dataset.day + ' ' + b.textContent);
    list.scrollTop = 0;
    if (open && b.matches(':focus-visible')) extra[0].querySelector('button').focus();
    else if (open) extra[0].scrollIntoView({block: 'nearest'});
    else if (!open) b.scrollIntoView({block: 'nearest'});
  });
});
document.querySelectorAll('[data-cview]').forEach(function (b) {  // 주가 차트: 수익률 ↔ 주가 3년 (그림·자료·제목 함께)
  b.addEventListener('click', function () {
    var sc = b.closest('section');
    sc.querySelectorAll('[data-cview]').forEach(function (o) { o.setAttribute('aria-pressed', o === b); });
    sc.querySelectorAll('[data-cv]').forEach(function (p) { p.hidden = p.dataset.cv !== b.dataset.cview; });
    sc.querySelector('[data-ctitle]').textContent = b.dataset.title;
  });
});
document.querySelectorAll('[data-fs-pick]').forEach(function (p) {  // Financial Summary 폰: 고른 두 기간만
  var t = p.closest('.fs-pick').nextElementSibling.querySelector('table');
  function go() { var k = +p.value, on = (p.selectedOptions[0].dataset.cols || k + ',' + (k + 1)).split(',').map(Number); t.classList.toggle('pair', k > 0); t.classList.toggle('pair3', k > 0 && on.length > 2); [].forEach.call(t.rows, function (r) { [].forEach.call(r.cells, function (c, i) { c.classList.toggle('off', k > 0 && i > 0 && on.indexOf(i) < 0); }); }); }
  p.addEventListener('change', go); go(); p._go = go;
  p.addEventListener('change', function () {  // (E) 기간을 고르거나 벗어나면 「컨센서스 보기」 단추도 같은 상태로
    if (!p.dataset.est || +p.value === 0) return; var on = p.selectedIndex === +p.dataset.est;
    document.documentElement.classList.toggle('show-est', on); document.querySelectorAll('[data-est-toggle]').forEach(function (o) { o.setAttribute('aria-pressed', on); });
    document.querySelectorAll('[data-fs-pick][data-est]').forEach(function (o) {  // 다른 하위 탭 · 분기 표도 같은 상태로 (12-22)
      if (o === p || +o.value === 0) return; var at = o.selectedIndex === +o.dataset.est;
      if (on !== at) { o.selectedIndex = on ? +o.dataset.est : +o.dataset.dfl; o._go(); }
    });
  });
});
(function () {  // 어닝스모니터 · 주주총회: 좁은 폭에서는 이름 바로 뒤에 핵심 칸 (12-22) + 폭 전환 시 초점 보존
  var mq = matchMedia('(max-width: 1023.98px)'), ts = [].slice.call(document.querySelectorAll('table[data-lead]'));
  function set() {
    var act = document.activeElement;
    ts.forEach(function (t) {
      var ld = t.dataset.lead.split(',').map(Number);
      [].forEach.call(t.rows, function (r) {
        var c = r._c || (r._c = [].slice.call(r.cells)), nm = t._nm || (t._nm = t.classList.contains('pin2') ? 1 : 0);
        var o = mq.matches ? c.slice(0, nm + 1).concat(ld.map(function (i) { return c[i]; }), c.filter(function (_, i) { return i > nm && ld.indexOf(i) < 0; })) : c;
        o.forEach(function (x) { r.appendChild(x); });
      });
      if (act && t.contains(act)) {
        if (act.offsetParent) act.focus({ preventScroll: true });
        else { var px = t.closest('section') && t.closest('section').querySelector('[data-sort-proxy]'); if (px && px.offsetParent) px.focus({ preventScroll: true }); }
      }
    });
  }
  if (ts.length) { set(); mq.addEventListener('change', set); }
})();
document.querySelectorAll('[data-empty-btn]').forEach(function (b) {  // 재무 표: 모든 기간이 빈 줄 보기
  b.addEventListener('click', function () { var on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); b.previousElementSibling.querySelector('table').classList.toggle('show-empty', on); b.textContent = on ? '빈 항목 숨기기' : '빈 항목 포함'; });
});
document.querySelectorAll('[data-expand]').forEach(function (b) {  // 항목 이름을 눌러도 열림
  var c = b.closest('th, td');
  c.addEventListener('click', function (e) { if (!b.contains(e.target) && b.offsetWidth) b.click(); });
});
document.querySelectorAll('.co-bar > nav, .subtabs').forEach(function (n) {  // 폰: 지금 메뉴가 화면 밖이면 보이는 자리로
  var w0 = n.clientWidth; new ResizeObserver(function () { if (n.clientWidth === w0) return; w0 = n.clientWidth; var c = n.querySelector('[aria-current="page"], [aria-pressed="true"]'); if (c && n.scrollWidth > w0) n.scrollLeft = c.offsetLeft - (w0 - c.offsetWidth) / 2; }).observe(n);  /* 창을 줄이거나 돌려도 */
  var c = n.querySelector('[aria-current="page"]'); if (c && n.scrollWidth > n.clientWidth) n.scrollLeft = c.offsetLeft - (n.clientWidth - c.offsetWidth) / 2;
});
(function () {  // 옆으로 밀 수 있는 표 · 서브메뉴: 더 있는 쪽 끝을 흐리게, 표는 키보드로도 밀 수 있게 (4차 개선: 안내 문구 제목 줄 이동 + 넘치는 모든 표 지원)
  var els = [].slice.call(document.querySelectorAll('.overflow-x-auto, .vscroll')).filter(function (x) { return !x.parentNode.classList.contains('vscroll'); });
  function findHintHost(x) {
    if (x.closest('[data-hint-inline]')) return null;
    var layBox = x.closest('[id]');
    if (layBox && layBox.querySelector(':scope > .lay-head')) return layBox.querySelector(':scope > .lay-head');
    var pg = x.closest('[data-paged]');
    if (pg && pg.querySelector('.meta-row')) return pg.querySelector('.meta-row');
    var sec = x.closest('section');
    if (sec && sec.querySelector(':scope > [data-card-head]')) return sec.querySelector(':scope > [data-card-head]');
    return null;
  }
  function one(x) {
    if (!x.clientWidth && !x.clientHeight) return;
    var over = x.scrollWidth > x.clientWidth + 2, v = x.classList.contains('vscroll'), hp = x.querySelector('table[data-headpin]');
    if (hp) { x.classList.toggle('hp-fit', !over); x.classList.toggle('hp-box', over); }  /* 재무분석 표 머리글 고정: 다 들어가면 화면에, 옆으로 밀어야 하면 표 칸 안에 */
    var tall = (v || hp && over) && x.scrollHeight > x.clientHeight + 2;
    x.classList.toggle('more', over && x.scrollLeft + x.clientWidth < x.scrollWidth - 2);
    if (x.matches('nav, .subtabs')) {
      x.classList.toggle('more-left', x.scrollLeft > 2);
      return;
    }
    x.classList.toggle('more-left', over && x.scrollLeft > 2);
    if (v) x.classList.toggle('more-below', tall && x.scrollTop + x.clientHeight < x.scrollHeight - 2);
    var fs = x.querySelector('table[data-fs]'), pk = fs && x.previousElementSibling && x.previousElementSibling.querySelector('select');
    if (fs && over && x.clientWidth && !x._at && innerWidth > 767 && pk && +pk.value) { x._at = 1; var h = fs.rows[0].cells; var k0 = +(pk.selectedOptions[0].dataset.cols || pk.value).split(',')[0]; x.scrollLeft = h[k0].offsetLeft - h[0].offsetWidth; }  /* 태블릿: 처음엔 최근 실적이 보이게 */
    var cap = x.querySelector('caption'), dir = over && tall ? '좌우·위아래' : over ? '좌우' : '위아래';
    if (over || tall) { x.tabIndex = 0; x.setAttribute('role', 'region'); x.setAttribute('aria-label', (cap ? cap.textContent : '표') + ', ' + dir + '로 이동'); }
    else { x.removeAttribute('tabindex'); x.removeAttribute('role'); x.removeAttribute('aria-label'); }
    if (x.querySelector('table')) {
      var narrow = innerWidth < 500;
      var txt = narrow ? (over && tall ? '↔↕ 스크롤' : over ? '↔ 옆으로 밀기' : '↕ 스크롤') : ((over ? '↔ ' : '') + (tall ? '↕ ' : '') + dir + '로 스크롤');
      if (!x._hint && (over || tall)) {
        var host = findHintHost(x);
        if (host) {
          x._hint = document.createElement('span'); x._hint.className = 'scroll-hint no-print';
          x._hint.setAttribute('aria-hidden', 'true'); host.appendChild(x._hint);
        } else {
          x._hint = document.createElement('p'); x._hint.className = 'scroll-hint no-print';
          x._hint.setAttribute('aria-hidden', 'true'); x.before(x._hint);
        }
      }
      if (x._hint) {
        x._hint.hidden = !over && !tall;
        if (x._hint.textContent !== txt) x._hint.textContent = txt;
      }
    }
  }
  els.forEach(function (x) { x.addEventListener('scroll', function () { one(x); }, { passive: true }); if (window.ResizeObserver) { var ro = new ResizeObserver(function () { one(x); }); ro.observe(x); if (x.firstElementChild) ro.observe(x.firstElementChild); } else one(x); });
  addEventListener('cw-relayout', function () { els.forEach(one); });
})();
document.addEventListener('click', function (e) {  // 바깥 누르면 목록 닫힘
  document.querySelectorAll(':is([data-group="dd"], [data-group="peer"], [data-group="mobile"])[aria-expanded="true"]').forEach(function (b) { var box = document.getElementById(b.dataset.toggle); if (!b.contains(e.target) && !box.contains(e.target)) b._set(false); });
});
document.addEventListener('click', function (e) {  // 떠 있는 판(지표 도움말): 바깥 누르면 닫힘 (사용자 12-14)
  document.querySelectorAll('details[data-pop][open]').forEach(function (d) { if (!d.contains(e.target)) d.open = false; });
});
document.addEventListener('keydown', function (e) {  // Esc 로도 닫힘
  if (e.key === 'Escape') document.querySelectorAll('details[data-pop][open]').forEach(function (d) { d.open = false; d.querySelector('summary').focus(); });
});
document.querySelectorAll('[data-pick]').forEach(function (b) {  // 자료 없이 선택 모양만 바뀜 (기준분기)
  b.addEventListener('click', function () { b.parentNode.querySelectorAll('[data-pick]').forEach(function (o) { o.setAttribute('aria-pressed', o === b); });
    if (b.dataset.view) { var t = b.parentNode.parentNode.querySelector('[data-view-title]'); if (t) t.textContent = b.dataset.view; } });
});
document.querySelectorAll('[data-dir-btn]').forEach(function (b) {  // 상향·하향 등: 그 칸의 모든 항목 표 함께
  b.addEventListener('click', function () {
    var v = b.dataset.dirBtn, sc = b.closest('[data-dir-scope]');
    b.parentNode.querySelectorAll('[data-dir-btn]').forEach(function (o) { o.setAttribute('aria-pressed', o === b); });
    sc.querySelectorAll('[data-dir]').forEach(function (p) { p.hidden = p.dataset.dir !== v; });
  });
});
document.querySelectorAll('[data-per-btn]').forEach(function (b) {  // 연간·분기: 하위 탭 묶음 모두 함께
  b.addEventListener('click', function () {
    var v = b.dataset.perBtn;
    b.parentNode.querySelectorAll('[data-per-btn]').forEach(function (o) { o.setAttribute('aria-pressed', o === b); });
    document.querySelectorAll('[data-per]').forEach(function (p) { p.hidden = p.dataset.per !== v; });
  });
});
document.querySelectorAll('[data-seg]').forEach(function (b) {
  b.addEventListener('click', function () {
    b.parentNode.querySelectorAll('[data-seg]').forEach(function (o) { o.setAttribute('aria-pressed', o === b); document.getElementById(o.dataset.seg).hidden = o !== b; });
  });
});
/* 폰 메뉴·검색 열고 닫기 */
document.querySelectorAll('[data-toggle]').forEach(function (b) {
  var box = document.getElementById(b.dataset.toggle), name = b.getAttribute('aria-label').replace(' 열기', '').replace(' 닫기', '');
  function set(open) {
    box.hidden = !open; b.setAttribute('aria-expanded', open);
    if (b.classList.contains('panel-btn')) {
      b.textContent = open ? name + ' 닫기' : name;
      b.setAttribute('aria-label', b.textContent + ' · ' + box.querySelector('p').textContent);
    } else b.setAttribute('aria-label', name + (open ? ' 닫기' : ' 열기'));
    var o = b.querySelector('[data-open]'), c = b.querySelector('[data-close]'); if (o && c) { o.style.display = open ? 'none' : ''; c.style.display = open ? '' : 'none'; } /* svg 는 hidden 속성이 안 먹음 */
    if (open && b.dataset.group && b.dataset.group !== 'mobile') { box.style.left = ''; var ov = box.getBoundingClientRect().right - document.documentElement.clientWidth + 16; if (ov > 0 && getComputedStyle(box).position === 'absolute') box.style.left = -ov + 'px'; }  /* 오른쪽 끝 단추: 화면 안으로 당김 (12-22) */
    if (open && box.querySelector('input')) box.querySelector('input').focus();
    if (open && b.dataset.group) document.querySelectorAll('[data-group="' + b.dataset.group + '"]').forEach(function (o) { if (o !== b && o._set) o._set(false); });  /* 같은 묶음은 하나만 열림 (경쟁사 종목 바꾸기) */
  }
  if (b.classList.contains('panel-btn')) b.setAttribute('aria-label', name + ' · ' + box.querySelector('p').textContent);
  b._set = set;
  b.addEventListener('click', function () { set(box.hidden); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !box.hidden && (box.contains(e.target) || b === e.target || b.dataset.group && !e.defaultPrevented)) { set(false); b.focus(); } });
});
/* 재무 표 펼치기(+) — SVG 선 아이콘 보존 (aria-expanded CSS로 +/– 전환) */
document.querySelectorAll('[data-expand]').forEach(function (b) {
  b.addEventListener('click', function () {
    var open = b.getAttribute('aria-expanded') !== 'true', tb = b.closest('tbody');
    function set(code, show) {
      tb.querySelectorAll('tr[data-parent="' + code + '"]').forEach(function (r) {
        r.hidden = !show;
        var c = r.querySelector('[data-expand]');
        if (!show && c) { c.setAttribute('aria-expanded', 'false'); c.setAttribute('aria-label', c.getAttribute('aria-label').replace('접기', '펼치기')); set(r.dataset.code, false); }
      });
    }
    set(b.dataset.expand, open);
    b.setAttribute('aria-expanded', open);
    b.setAttribute('aria-label', b.getAttribute('aria-label').replace(open ? '펼치기' : '접기', open ? '접기' : '펼치기'));
  });
});
