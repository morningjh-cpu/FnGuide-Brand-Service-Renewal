/* 이름 · 코드 · 영문 이름 · 첫소리(ㅅㅅ)로 찾기 */
function cwCho(s) { return s.replace(/[가-힣]/g, function (c) { return 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'[Math.floor((c.charCodeAt(0) - 44032) / 588)]; }); }
function cwTop(s, q) { q = q.toLowerCase().trim(); return s[0].toLowerCase().indexOf(q) === 0 || s[1].indexOf(q) === 0 || cwCho(s[0]).indexOf(q) === 0 ? 1 : 0; }  /* 앞글자가 맞는 종목 먼저 */
function cwHit(s, q) { q = q.toLowerCase().trim(); return s[0].toLowerCase().indexOf(q) > -1 || s[1].toLowerCase().indexOf(q) > -1 || (s[4] || '').toLowerCase().indexOf(q) > -1 || /^[ㄱ-ㅎ]+$/.test(q) && cwCho(s[0]).indexOf(q) > -1; }
/* 종목 자동완성 — 와이즈리포트 DS searchbar-keyword-new(compact-stock) 모양 (사용자 12-13) */
document.querySelectorAll('[data-ac]').forEach(function (inp) {
  var box = document.getElementById(inp.getAttribute('aria-controls')), cur = -1, head = !!inp.closest('form[role=search]');  /* head = 맨 위 종목 검색 */
  function esc(t) { return t.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function hi(name, q) { var i = name.toLowerCase().indexOf(q.toLowerCase()); return i < 0 ? esc(name) : esc(name.slice(0, i)) + '<b>' + esc(name.slice(i, i + q.length)) + '</b>' + esc(name.slice(i + q.length)); }
  function close() { box.hidden = true; inp.setAttribute('aria-expanded', 'false'); inp.removeAttribute('aria-activedescendant'); cur = -1; }
  function mark(k) { var rs = box.querySelectorAll('.rw'); rs.forEach(function (r, i) { r.classList.toggle('is-hover', i === k); r.setAttribute('aria-selected', i === k); }); cur = k; }
  var src = inp.dataset.ac === 'etf' ? window.CW_ETFS : inp.dataset.ac === 'agm' ? [].map.call(document.querySelectorAll('tr[data-q]'), function (r) { var k = r.dataset.q.indexOf(' '); return [r.dataset.q.slice(k + 1), r.dataset.q.slice(0, k)]; }) : head ? window.CW_STOCKS.concat(window.CW_ETFS) : window.CW_STOCKS;  /* 주주총회: 표에 있는 기업만 추천 */
  function pick(v) {
    inp.value = v; close(); inp.dispatchEvent(new CustomEvent('ac-pick')); if (!head) return;
    var e = window.CW_ETFS.filter(function (x) { return x[0] === v; })[0], k = e || window.CW_STOCKS.filter(function (x) { return x[0] === v; })[0]; if (!k) return;
    if (e) { location.href = e[3]; return; }
    var own = '005930';  /* 기업은 보던 탭을 유지한 채 종목만 바꿈 */
    var page = document.documentElement.dataset.own === '005930' ? location.pathname.split('/').pop() : 'c-a.html';
    location.href = page + (k[1] === own ? '' : '?cmp_cd=' + k[1]);
  }
  function draw() {
    var q = inp.value.trim(); inp.removeAttribute('aria-activedescendant'); box.scrollTop = 0;
    if (!q) { close(); return; }
    var list = (src || []).filter(function (s) { return cwHit(s, q); }).sort(function (a, b) { return cwTop(b, q) - cwTop(a, q); }).slice(0, 8);
    box.innerHTML = list.length ? list.map(function (s, i) { return '<div class="rw" role="option" id="' + box.id + '-' + i + '" data-name="' + esc(s[0]) + '"><span class="k">' + hi(s[0], q) + '</span><span class="cd">' + (s[1].indexOf(q) > -1 ? '<b>' + esc(s[1]) + '</b>' : esc(s[1])) + (s[2] ? ' · ' + esc(s[2].split(' · ')[0]) : '') + '</span></div>'; }).join('')
      : '<div class="no"><b>일치하는 검색 결과가 없어요.</b><span>' + '입력한 검색어를 확인해 주세요.' + '</span></div>';
    box.hidden = false; inp.setAttribute('aria-expanded', 'true'); cur = -1;
    box.querySelectorAll('.rw').forEach(function (r, i) {
      r.addEventListener('mousedown', function (e) { e.preventDefault(); pick(r.dataset.name); });
      r.addEventListener('mouseenter', function () { mark(i); });
    });
  }
  inp._pick = pick; inp._src = src;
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
/* 종목 찾기 창 (원본 돋보기 창 · 사용자 12-24): 시장 · 가나다 · 이름. 고르면 원래 검색칸에서 고른 것과 같음 */
(function () {
  var dlg = null, inp = null, S = { m: '', c: '', q: '' }, ABC = '가나다라마바사아자차카타파하'.split('').concat('A~Z', '0~9');
  function el(t, c, x) { var n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; }
  function first(n) {  /* 이름 첫 글자의 묶음 */
    var c = n.charAt(0), k = 'ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ'.indexOf({ ㄲ: 'ㄱ', ㄸ: 'ㄷ', ㅃ: 'ㅂ', ㅆ: 'ㅅ', ㅉ: 'ㅈ' }[cwCho(c)] || cwCho(c)); return k > -1 ? ABC[k] : /[a-z]/i.test(c) ? 'A~Z' : /\d/.test(c) ? '0~9' : '';
  }
  function make() {
    dlg = document.body.appendChild(el('dialog', 'cal-dlg fd-dlg')); dlg.setAttribute('aria-labelledby', 'fd-t');
    var h = el('div', 'flex justify-between items-center'), t = el('h2', 'text-[20px] font-bold', '종목 찾기'), x = el('button', 'fd-x', '×'); t.id = 'fd-t'; x.type = 'button'; x.setAttribute('aria-label', '닫기'); x.addEventListener('click', function () { dlg.close(); }); h.appendChild(t); h.appendChild(x); dlg.appendChild(h);
    var r = el('div', 'fd-row'), s = el('select', 'fd-sel'), i = el('input', 'fd-in'); s.setAttribute('aria-label', '시장'); i.type = 'search'; i.placeholder = '종목명, 종목코드'; i.setAttribute('aria-label', '종목명, 종목코드'); r.appendChild(s); r.appendChild(i); dlg.appendChild(r);
    var a = el('div', 'fd-abc'); a.setAttribute('role', 'group'); a.setAttribute('aria-label', '첫 글자'); ABC.forEach(function (c) { var b = el('button', '', c); b.type = 'button'; b.addEventListener('click', function () { S.c = S.c === c ? '' : c; draw(); }); a.appendChild(b); }); dlg.appendChild(a);
    dlg.appendChild(el('p', 'fd-n num')).setAttribute('aria-live', 'polite'); dlg.appendChild(el('ul', 'fd-l')); dlg.appendChild(el('p', 'note mt-3', '담아 둔 종목에서 찾습니다. 나머지 종목은 자료 연결 후 표시됩니다.'));
    s.addEventListener('change', function () { S.m = s.value; draw(); }); i.addEventListener('input', function () { S.q = i.value; draw(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', function () { var f = dlg._from; setTimeout(function () {  /* 초점을 연 단추로. 그 단추가 든 판이 닫혔으면 판을 여는 단추로 */
      var a = document.activeElement; if (a && a !== document.body && a.offsetWidth) return;
      if (!f.offsetWidth) { var w = f.closest('#m-search, [id^=peer-]'); f = w && document.querySelector('[data-toggle="' + w.id + '"]'); } if (f) f.focus();
    }, 0); });
  }
  function draw() {
    var src = inp._src === window.CW_ETFS ? window.CW_ETFS : inp.closest('form[role=search]') ? window.CW_STOCKS.concat(window.CW_ETFS) : window.CW_STOCKS;
    var ls = src.filter(function (s) { return (!S.m || s[2].indexOf(S.m) === 0) && (!S.c || first(s[0]) === S.c) && (!S.q.trim() || cwHit(s, S.q)); }).sort(function (a, b) { return a[0].localeCompare(b[0], 'ko'); }), ul = dlg.querySelector('.fd-l');
    dlg.querySelectorAll('.fd-abc button').forEach(function (b) { b.setAttribute('aria-pressed', b.textContent === S.c); });
    dlg.querySelector('.fd-n').textContent = '총 ' + ls.length.toLocaleString() + '개 종목'; ul.textContent = ''; ul.scrollTop = 0;
    ls.forEach(function (s) { var li = el('li'), b = el('button', ''); b.type = 'button'; b.appendChild(el('span', 'k', s[0])); b.appendChild(el('span', 'num', s[1])); b.appendChild(el('span', 'm', s[2].split(' · ')[0])); b.addEventListener('click', function () { dlg.close(); inp._pick(s[0]); }); li.appendChild(b); ul.appendChild(li); });
    if (!ls.length) ul.appendChild(el('li', 'fd-0', S.m || S.c || S.q ? '담아 둔 종목 가운데 맞는 것이 없습니다.' : ''));
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-find-open]'); if (!b) return; if (!dlg) make(); dlg._from = b;
    inp = b.dataset.findOpen ? document.getElementById(b.dataset.findOpen) : b.closest('[id^=peer-]').querySelector('[data-ac]'); S = { m: '', c: '', q: inp.value };
    var s = dlg.querySelector('.fd-sel'); s.textContent = ''; (inp._src === window.CW_ETFS ? ['ETF', 'ETN'] : ['코스피', '코스닥', '코넥스', 'K-OTC']).reduce(function (o, m) { return o.concat([[m, m]]); }, [['', inp._src === window.CW_ETFS ? '전체' : '전체 시장']]).forEach(function (o) { var x = el('option', '', o[1]); x.value = o[0]; s.appendChild(x); });
    dlg.querySelector('.fd-in').value = S.q; draw(); dlg.showModal(); dlg.querySelector('.fd-in').focus();
  });
})();
(function () {  /* 맨 위로 (원본 btn_top) */
  var b = document.createElement('button'); b.type = 'button'; b.className = 'to-top no-print'; b.setAttribute('aria-label', '맨 위로'); b.title = '맨 위로'; b.hidden = true; b.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 7-7 7 7"/><path d="M12 19V5"/></svg>';
  document.body.appendChild(b); b.addEventListener('click', function () { scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); var m = document.getElementById('content'); if (m) m.focus({ preventScroll: true }); });
  var y0 = scrollY, tm = 0, small = matchMedia('(max-width: 767.98px)');
  function chk() {  /* 폰: 표의 숫자를 가리지 않게 위로 올릴 때만 잠깐 */
    var y = scrollY, up = y < y0; if (Math.abs(y - y0) > 4 || !small.matches) { b.hidden = y < 600 || small.matches && !up; y0 = y; }
    clearTimeout(tm); if (small.matches && !b.hidden) tm = setTimeout(function () { if (small.matches) b.hidden = true; }, 2500);
  }
  addEventListener('scroll', chk, { passive: true }); chk();
})();
document.querySelectorAll('[data-ind-est]').forEach(function (b) {  // 업종분석: 표마다 2026 ↔ 2021 (원본 연간컨센서스보기)
  b.addEventListener('click', function () { var on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); b.parentNode.nextElementSibling.querySelector('table').classList.toggle('no-est', !on); });
});
(function () {  // 경쟁사분석: 계정 이름 → 위 차트의 계정 (자산총계만 담음)
  var w = document.querySelector('[data-acct-card]'), bs = document.querySelectorAll('[data-acct]'); if (!w || !bs.length) return;
  var sec = w.querySelector('section'), h = sec.querySelector('h2 span'), d0 = bs[0], note = null; bs.forEach(function (b) { if (b.getAttribute('aria-pressed') === 'true') d0 = b; });
  function go(b, move) {
    bs.forEach(function (o) { o.setAttribute('aria-pressed', o === b); }); h.textContent = b.dataset.acct + ' 비교'; var off = b !== d0; if (note) note.remove(); note = null;
    [].forEach.call(sec.children, function (c, i) { if (i) c.classList.toggle('cw-off', off); }); var x = sec.children[0]; [].forEach.call(x.querySelectorAll('h2 > span + span, .panel-btn'), function (c) { c.classList.toggle('cw-off', off); });
    if (off) { note = CW.waiting(b.dataset.acct + ' 비교', function () { go(d0); }); x.after(note); }
    CW.keep('acct', off ? b.dataset.acct : ''); if (move) sec.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }
  bs.forEach(function (b) { b.addEventListener('click', function () { go(b, true); }); });
  var v = new URLSearchParams(location.search).get('acct'); bs.forEach(function (b) { if (v && b.dataset.acct === v && b !== d0) go(b); });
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
    if (paged && paged._part) {
      if (th === initTh && dir === initDir) { t._resetSort(); paged._order = null; }
      else paged._order = { i: idx, dir: dir, text: th.dataset.label + ' ' + (dir === 'ascending' ? '오름차순' : '내림차순') };
    }
    rows.forEach(function (r, i) {
      t.tBodies[0].appendChild(r);
      if (r.hasAttribute('data-pg')) r.dataset.pg = String(Math.floor(i / 20) + 1);
      if (more) { r.toggleAttribute('data-more', i >= top); r.hidden = i >= top && more.getAttribute('aria-expanded') !== 'true'; }
    });
    if (paged && paged._show) paged._show(1);
    updateSub(th, dir);
    var px = t.closest('section') && t.closest('section').querySelector('[data-sort-proxy]');
    if (px) {
      var pIdx = +px.dataset.sortProxy, on = (idx === pIdx);
      px.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (on) px.dataset.dir = dir; else delete px.dataset.dir;
    }
  }
  t._sort = function (i, dir) { var th = t.tHead.rows[0].cells[i]; if (th && th.dataset.sort) applySort(th, dir); };
  t._resetSort = function () {
    var pg = t.closest('[data-paged]'); if (pg) pg._order = null;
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
    b.textContent = open ? (b.dataset.label || '21개사 모두 보기') : '접기';
    if (open && t.getBoundingClientRect().top < (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0)) t.scrollIntoView({block: 'start'});
  });
});

/* 컨센서스 보기: 연간(y) · 분기(q) (E) 칸을 묶음(data-sc)마다 따로 열고 닫음 */
function estBtn(sc, k) { return document.querySelector('[data-est-toggle="' + k + '"][data-sc="' + sc + '"]'); }
function estOn(sc, k) { var b = estBtn(sc, k); return !!b && b.getAttribute('aria-pressed') === 'true'; }
function setEst(sc, k, on) { var b = estBtn(sc, k); if (b) b.setAttribute('aria-pressed', on); document.querySelectorAll('[data-per][data-sc="' + sc + '"]').forEach(function (p) { p.classList.toggle('show-e' + k, on); }); }
function estPanes(sc, f) { document.querySelectorAll('[data-per][data-sc="' + sc + '"] [data-fs-pick]').forEach(f); }
document.querySelectorAll('[data-est-toggle]').forEach(function (b) {
  b.addEventListener('click', function () {
    var on = b.getAttribute('aria-pressed') !== 'true';
    setEst(b.dataset.sc, b.dataset.estToggle, on);
    estPanes(b.dataset.sc, function (p) {  /* 폰: 켜면 (E) 가 든 기간으로 */
      if (+p.value === 0) return; var k = on ? b.dataset.estToggle : estOn(b.dataset.sc, 'y') ? 'y' : 'q', i = p.getAttribute('data-est' + k);
      p.selectedIndex = +(i != null && estOn(b.dataset.sc, k) ? i : p.dataset.dfl); p._go();
    });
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
document.querySelectorAll('[data-paged]').forEach(function (w) {  // 쪽 넘김: 전체 건수대로 번호를 그리고, 담지 않은 쪽은 「자료 연결 후 표시」 + 주주총회 검색
  var SIZE = 20, rows = [].slice.call(w.querySelectorAll('tr[data-pg]')), nav = w.querySelector('[data-pager]'), info = w.querySelector('[data-pinfo]'), scr = w.querySelector('.overflow-x-auto'), total = +info.dataset.total, hit = null, wait = null, more = null, allB = w.querySelector('[data-all]'), tbl = w.querySelector('table[data-sortable]');
  w._part = rows.length < total;  /* 일부만 담은 표 */
  function hold(text, back) { wait = CW.waiting(text, back); scr.after(wait); }
  function show(p) {
    if (wait) wait.remove(); wait = null; w._page = p;
    if (more || w._order && more !== 0) {  /* 담지 않은 기간 · 기업을 찾거나, 일부만 담은 표를 다시 줄 세우면 답이 틀리므로 표 대신 안내 (plan/phase-3/09) */
      rows.forEach(function (r) { r.hidden = true; }); scr.hidden = !!more; nav.hidden = true; if (none) none.hidden = true;  /* 줄 세우기: 머리글은 남겨 반대 방향 · 다른 열로 바로 바꿀 수 있게 */ info.textContent = more ? '' : info.dataset.pinfo;
      hold([more, w._order && w._order.text].filter(Boolean).join(' · '), more ? reset : function () { tbl._resetSort(); show(1); if (window.cwSave) cwSave(); }); return;
    }
    if (w._all) {
      rows.forEach(function (r) { r.hidden = false; }); scr.hidden = false; nav.hidden = true; info.textContent = info.dataset.pinfo;
      if (w._part) hold((rows.length + 1).toLocaleString() + '~' + total.toLocaleString() + '번째 자료'); return;
    }
    var list = [].filter.call(w.querySelectorAll('tr[data-pg]'), function (r) { return !hit || hit.indexOf(r) > -1; }), all = hit ? hit.length : total, pages = Math.ceil(all / SIZE) || 1;
    var from = (p - 1) * SIZE, need = Math.min(SIZE, all - from), part = list.slice(from, from + SIZE), ok = part.length > 0 || !need;
    rows.forEach(function (r) { r.hidden = !ok || part.indexOf(r) < 0; });
    scr.hidden = !ok || !all;
    if (part.length < need) hold(p + '쪽 · ' + (from + part.length + 1).toLocaleString() + '~' + (from + need).toLocaleString() + '번째 자료');
    info.textContent = (hit ? '조회 결과 ' + all + '건' : info.dataset.pinfo) + (pages > 1 ? ' · ' + p + ' / ' + pages + '쪽' : '');
    CW.pager(nav, p, pages, function (n) { show(n); if (window.cwSave) cwSave(); info.tabIndex = -1; info.focus({ preventScroll: true }); if (info.getBoundingClientRect().top < 12 + (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0)) info.scrollIntoView({ block: 'start' }); });
  }
  w._show = show; w._page = 1;
  var none = w.querySelector('[data-none]'), reset = null; show(1);
  if (allB) allB.addEventListener('click', function () { w._all = !w._all; allB.setAttribute('aria-pressed', w._all); allB.textContent = w._all ? '20개씩 보기' : '전체 보기'; show(1); if (window.cwSave) cwSave(); });
  var f = w.querySelector('[data-find]'); if (!f) return;
  var inp = f.querySelector('input[type=search]'), ds = f.querySelectorAll('input[type=date]'), low = rows.map(function (r) { return r.dataset.d; }).sort()[0], ok0, d0 = [ds[0].value, ds[1].value];
  inp.addEventListener('ac-pick', find);
  ok0 = d0.slice();
  function find() {
    if (ds[0].value && ds[1].value && ds[0].value > ds[1].value) { CW.toast('시작일이 종료일보다 늦습니다.'); ds[0].value = ok0[0]; ds[1].value = ok0[1]; }  /* 거꾸로 된 날짜는 전 날짜로 되돌림 */
    ok0 = [ds[0].value, ds[1].value];
    var q = inp.value.trim().toLowerCase(), a = ds[0].value, b = ds[1].value, bad = false, whole = !w._part || a > low && b && b <= d0[1];  /* whole: 이 기간의 일정을 모두 담고 있음 */
    hit = !q && a === d0[0] && b === d0[1] ? null : rows.filter(function (r) { return !bad && r.dataset.q.toLowerCase().indexOf(q) > -1 && (!a || r.dataset.d >= a) && (!b || r.dataset.d <= b); });
    more = !hit || whole ? whole ? 0 : null : q && hit.length ? null : [inp.value.trim(), a.replace(/-/g, '.') + ' ~ ' + b.replace(/-/g, '.')].filter(Boolean).join(' · ');  /* 담지 않은 자료를 「일정 없음」이라 하지 않음 */
    none.hidden = !hit || hit.length > 0; show(1); if (window.cwSave) cwSave();
  }
  w._find = function (q, a, b) { inp.value = q || ''; if (a) ds[0].value = a; if (b) ds[1].value = b; find(); };
  w._cond = function () { return [inp.value.trim(), ok0[0] === d0[0] ? '' : ok0[0], ok0[1] === d0[1] ? '' : ok0[1]]; };
  f.querySelector('[data-find-btn]').addEventListener('click', find);
  reset = function () { if (tbl) tbl._resetSort(); inp.value = ''; ds[0].value = d0[0]; ds[1].value = d0[1]; find(); };
  f.querySelector('[data-find-reset]').addEventListener('click', reset);
  inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') setTimeout(find, 0); });
  inp.addEventListener('input', function () { if (!inp.value) find(); });  /* 글자를 지우면 목록도 되돌림 */
});
document.querySelectorAll('[data-cview]').forEach(function (b) {  // 주가 차트: 수익률 ↔ 주가 3년 (그림·자료·제목 함께)
  b.addEventListener('click', function () {
    var sc = b.closest('section');
    sc.querySelectorAll('[data-cview]').forEach(function (o) { o.setAttribute('aria-pressed', o === b); });
    sc.querySelectorAll('[data-cv]').forEach(function (p) { p.hidden = p.dataset.cv !== b.dataset.cview; });
    sc.querySelector('[data-ctitle]').textContent = b.dataset.title;
    var dv = sc.querySelector('.panel-btn'), no = b.dataset.cview === 'v' || b.dataset.cview === 'f'; if (no && dv._set) dv._set(false); dv.classList.toggle('cw-off', no);  /* 자료가 없는 보기 */
  });
});
document.querySelectorAll('[data-fs-pick]').forEach(function (p) {  // Financial Summary 폰: 고른 두 기간만
  var t = p.closest('.fs-pick').nextElementSibling.querySelector('table');
  function go() { var k = +p.value, on = (p.selectedOptions[0].dataset.cols || k + ',' + (k + 1)).split(',').map(Number); t.classList.toggle('pair', k > 0); t.classList.toggle('pair3', k > 0 && on.length > 2); [].forEach.call(t.rows, function (r) { [].forEach.call(r.cells, function (c, i) { c.classList.toggle('off', k > 0 && i > 0 && on.indexOf(i) < 0); }); }); }
  p.addEventListener('change', go); go(); p._go = go;
  p.addEventListener('change', function () {  // (E) 기간을 고르거나 벗어나면 「컨센서스 보기」 단추도 같은 상태로
    var pane = p.closest('[data-per][data-sc]'); if (!pane || +p.value === 0) return; var sc = pane.dataset.sc;
    var is = function (o, k) { var i = o.getAttribute('data-est' + k); return i != null && o.selectedIndex === +i; };
    ['y', 'q'].forEach(function (k) { if (p.getAttribute('data-est' + k) != null) setEst(sc, k, is(p, k)); });
    estPanes(sc, function (o) {  // 다른 하위 탭 · 분기 표도 같은 상태로 (12-22)
      if (o === p || +o.value === 0) return; var k = ['y', 'q'].filter(function (x) { return o.getAttribute('data-est' + x) != null && estOn(sc, x); })[0];
      if (k ? !is(o, k) : is(o, 'y') || is(o, 'q')) { o.selectedIndex = +(k ? o.getAttribute('data-est' + k) : o.dataset.dfl); o._go(); }
    });
    if (window.cwSave) cwSave();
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
  b.addEventListener('click', function () { var on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); b.closest('section').querySelector('table').classList.toggle('show-empty', on); b.textContent = on ? '빈 항목 숨기기' : '빈 항목 포함'; });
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
  var els = [].slice.call(document.querySelectorAll('.overflow-x-auto, .vscroll, #content .seg')).filter(function (x) { return !x.parentNode.classList.contains('vscroll'); });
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
  function follow(x) {  /* 옆으로 미는 칸 안에서는 화면 위에 붙이기(sticky)가 안 되어 머리글을 내린 만큼 옮김 */
    var t = x.querySelector('table'), h = t && t.tHead; if (!h) return;
    if (!x.classList.contains('hp-flow')) { h.style.removeProperty('--hp-y'); return; }
    var top = document.documentElement.classList.contains('co-on') ? document.querySelector('[data-co-stick]').offsetHeight : 0;
    h.style.setProperty('--hp-y', Math.max(0, Math.min(top - t.getBoundingClientRect().top, t.offsetHeight - h.offsetHeight - 40)) + 'px');
  }
  function followAll() { document.querySelectorAll('.hp-flow').forEach(follow); }
  addEventListener('scroll', followAll, { passive: true });
  new MutationObserver(followAll).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });  /* 요약 띠가 나타나고 사라질 때 */
  function one(x) {
    if (!x.clientWidth && !x.clientHeight) return;
    var over = x.scrollWidth > x.clientWidth + 2, v = x.classList.contains('vscroll'), hp = x.querySelector('table[data-headpin]') || !v && x.querySelector(':scope > table.tbl > thead') && x.querySelector('table.tbl');
    if (hp && !hp.hasAttribute('data-headpin')) {  /* 긴 표만 (사용자 12-23 「작은 영역은 스티키 하지마」): 600px 넘게 길 때. 펼치거나 걸러서 길이가 바뀌면 다시 정함 */
      var pin = hp.offsetHeight > (hp.hasAttribute('data-toppin') ? 580 : 600);
      hp.toggleAttribute('data-toppin', pin);
      if (!pin) { x.classList.remove('hp-fit', 'hp-box', 'hp-flow'); hp.tHead.querySelectorAll('th,td').forEach(function (c) { c.style.top = ''; }); hp = null; }
    }
    if (hp) {  /* 긴 표 머리글 고정: 다 들어가면 화면 맨 위(요약 띠가 있으면 그 아래)에, 옆으로 밀어야 하면 표 칸 안에 */
      var flow = over && hp.hasAttribute('data-fs');  /* 재무 표(Financial Summary · 재무분석 · 투자지표): 세로 스크롤 상자 없이 끝까지 보이고 머리글만 화면 위에 (사용자 12-24) */
      x.classList.toggle('hp-fit', !over); x.classList.toggle('hp-box', over && !flow); x.classList.toggle('hp-flow', flow); follow(x);
      for (var y = 0, i = 0; i < hp.tHead.rows.length; i++) { if (i) [].forEach.call(hp.tHead.rows[i].cells, function (c) { c.style.top = 'calc(var(--pin-top, 0px) + ' + y + 'px)'; }); y += hp.tHead.rows[i].offsetHeight; }  /* 두 줄 머리글: 둘째 줄은 첫 줄 아래에 */
    }
    var tall = (v || hp && over) && x.scrollHeight > x.clientHeight + 2;
    x.classList.toggle('more', over && x.scrollLeft + x.clientWidth < x.scrollWidth - 2);
    if (x.matches('nav, .subtabs, .seg')) {
      x.classList.toggle('more-left', x.scrollLeft > 2);
      return;
    }
    x.classList.toggle('more-left', over && x.scrollLeft > 2);
    if (v) x.classList.toggle('more-below', tall && x.scrollTop + x.clientHeight < x.scrollHeight - 2);
    var fs = x.querySelector('table[data-fs]'), pk = fs && x.previousElementSibling && x.previousElementSibling.querySelector('select');
    if (fs && over && x.clientWidth && !x._at && innerWidth > 767 && pk && +pk.value) { x._at = 1; var h = fs.rows[0].cells; var k0 = +(pk.selectedOptions[0].dataset.cols || pk.value).split(',')[0]; x.scrollLeft = h[k0].offsetLeft - h[0].offsetWidth; }  /* 태블릿: 처음엔 최근 실적이 보이게 */
    if (fs && over && fs.hasAttribute('data-fs-all')) {  /* 좁은 폭: 최근 결산부터. 글꼴이 늦게 오거나 폭이 바뀌어 칸 자리가 달라지면 다시 맞춤(손으로 민 뒤에는 그대로) */
      var h0 = fs.tHead.rows[0].cells[0], t0 = fs.getBoundingClientRect().left + h0.offsetWidth, mx = x.scrollWidth - x.clientWidth;
      fs.style.setProperty('--fs-h', h0.offsetWidth + 18 + 'px');  /* 연간 · 분기 이름이 멈추는 자리 = 이름 칸 바로 오른쪽 */
      var lc = [].filter.call(fs.tHead.rows[1].cells, function (c) { return c.dataset.fx !== 'y0' && c.dataset.fx !== 'q0'; }).slice(0, 4);
      var want = lc.reduce(function (m, c) { var v = Math.round(c.getBoundingClientRect().left - t0); return v <= mx ? v : m; }, 0);  /* 끝까지 밀어도 닿지 않으면 그 앞 기간에 맞춤 */
      var free = !x._at || Math.abs(x.scrollLeft - x._sl) < 3 || x._aw !== innerWidth && x.scrollLeft >= mx - 2;
      if (free && (!x._at || Math.abs(want - x._as) > 1 || x._aw !== innerWidth)) { x.scrollLeft = want; x._as = want; x._sl = x.scrollLeft; }
      if (!x._at && window.ResizeObserver) { var ro = new ResizeObserver(function () { x.dispatchEvent(new Event('scroll')); }); [h0].concat(lc).forEach(function (c) { ro.observe(c); }); }
      x._at = 1; x._aw = innerWidth;
    }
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
  els.forEach(function (x) { x.addEventListener('scroll', function () { one(x); }, { passive: true }); if (window.ResizeObserver) { var ro = new ResizeObserver(function () { cancelAnimationFrame(x._raf); x._raf = requestAnimationFrame(function () { one(x); }); }); ro.observe(x); if (x.firstElementChild) ro.observe(x.firstElementChild); } one(x); });
  addEventListener('cw-relayout', function () { els.forEach(one); });
})();
(function () {  // 위에 붙는 기업 요약 띠 (사용자 12-23): 서브메뉴 줄이 화면 위로 다 지나가면 나타남. 표 머리글은 띠 바로 아래에 붙음(--co-top)
  var st = document.querySelector('[data-co-stick]'), bar = document.querySelector('.co-bar'), mini = document.querySelector('[data-co-mini]'), root = document.documentElement, on = null; if (!st || !bar) return;
  function chk() {
    var v = (mini && mini.offsetHeight ? mini : bar).getBoundingClientRect().bottom <= 0;  /* 요약을 접으면 서브메뉴 아래 작은 카드까지 지나간 뒤에 */
    if (v === on) return; on = v;
    if (!v && st.contains(document.activeElement)) document.activeElement.blur();
    st.inert = !v; root.classList.toggle('co-on', v);
  }
  addEventListener('scroll', chk, { passive: true }); addEventListener('resize', chk); chk();
  new MutationObserver(chk).observe(root, { attributes: true, attributeFilter: ['class'] });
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
document.querySelectorAll('[data-per-btn]').forEach(function (b) {  // 연간·분기: 같은 묶음(data-sc)의 표만 함께
  b.addEventListener('click', function () {
    var v = b.dataset.perBtn, sc = b.parentNode.dataset.sc;
    b.parentNode.querySelectorAll('[data-per-btn]').forEach(function (o) { o.setAttribute('aria-pressed', o === b); });
    document.querySelectorAll('[data-per][data-sc="' + sc + '"]').forEach(function (p) { p.hidden = p.dataset.per !== v; });
    var ey = estBtn(sc, 'y'); if (ey) ey.hidden = v === 'Q';  /* 분기 표에는 연간 (E) 칸이 없음 */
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
    var row = b.classList.contains('panel-btn') && b.closest('.items-stretch');
    if (row) {  /* 나란한 카드: 「데이터」를 연 카드만 길어지고 옆 카드는 그대로 (plan/phase-3/08) */
      var any = row.querySelector('.panel-btn[aria-expanded="true"]');
      if (open && !row.style.alignItems) { box.hidden = true; [].forEach.call(row.children, function (c) { c.style.minHeight = c.offsetHeight + 'px'; }); box.hidden = false; row.style.alignItems = 'start'; }
      else if (!any) { [].forEach.call(row.children, function (c) { c.style.minHeight = ''; }); row.style.alignItems = ''; }
    }
    if (open && box.querySelector('input')) box.querySelector('input').focus();
    if (open && b.dataset.group) document.querySelectorAll('[data-group="' + b.dataset.group + '"]').forEach(function (o) { if (o !== b && o._set) o._set(false); });  /* 같은 묶음은 하나만 열림 (경쟁사 종목 바꾸기) */
  }
  if (b.classList.contains('panel-btn')) b.setAttribute('aria-label', name + ' · ' + box.querySelector('p').textContent);
  b._set = set;
  b.addEventListener('click', function () { set(box.hidden); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !box.hidden && (box.contains(e.target) || b === e.target || b.dataset.group && !e.defaultPrevented)) { set(false); b.focus(); } });
});
/* 재무 표 펼치기(+) — SVG 선 아이콘 보존 (aria-expanded CSS로 +/– 전환) */
document.querySelectorAll('[data-fs-ext]').forEach(function (b) {  // Financial Summary 전체: 묶음별 컨센서스 보기
  b.addEventListener('click', function () {
    var on = b.getAttribute('aria-expanded') !== 'true', t = b.closest('table'), g = b.dataset.fsExt;
    b.setAttribute('aria-expanded', on);
    t.querySelectorAll('[data-fx="' + g + '0"]').forEach(function (c) { c.hidden = on; });
    t.querySelectorAll('[data-fx="' + g + '1"]').forEach(function (c) { c.hidden = !on; });
  });
});
document.querySelectorAll('[data-expand]:not([data-fs-ext])').forEach(function (b) {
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
    tb.querySelectorAll('[data-expand="' + b.dataset.expand + '"]').forEach(function (x) {  // 같은 줄을 여는 단추끼리 함께 (어닝서프라이즈 전분기대비)
      x.setAttribute('aria-expanded', open);
      x.setAttribute('aria-label', x.getAttribute('aria-label').replace(open ? '펼치기' : '접기', open ? '접기' : '펼치기'));
    });
  });
});
/* 고른 조건을 주소에 남겨 새로 고쳐도 그대로 (plan/phase-3/08). 묶음마다 data-key, 값은 단추 이름. 처음 값이면 주소에서 뺌 */
(function () {
  var gs = [].slice.call(document.querySelectorAll('#content [data-key]'));
  function val(b) { return b.dataset.seg ? b.dataset.seg.slice(b.dataset.seg.lastIndexOf('-') + 1) : b.dataset.dirBtn || b.dataset.perBtn || b.dataset.v || b.textContent.trim(); }
  function on(g) { return [].filter.call(g.children, function (b) { return b.getAttribute('aria-pressed') === 'true'; })[0]; }
  var q = new URLSearchParams(location.search);
  gs.forEach(function (g) {
    var d0 = val(on(g)), v = q.get(g.dataset.key), b = v && [].filter.call(g.children, function (x) { return val(x) === v; })[0];
    g.addEventListener('click', function () { setTimeout(save, 0); }); g._d0 = d0; g._b0 = on(g);
    if (b && v !== d0) b.click();
  });
  var ests = [].slice.call(document.querySelectorAll('[data-est-toggle]')); (q.get('est') || '').split('.').forEach(function (x) { x = x.split('-'); var b = x[1] && estBtn(x[0], x[1]); if (b) b.click(); });
  ests.forEach(function (b) { b.addEventListener('click', save); });
  (function () {  /* 쪽 · 검색 · 정렬 */
    var w = pg(), t = w && w.querySelector('table[data-sortable]'), th = t && t.querySelector('th[aria-sort]'), s = /^(\d)([ad])$/.exec(q.get('sort') || ''); if (!w) return;
    if (th) t.dataset.sort0 = [].indexOf.call(th.parentNode.children, th) + th.getAttribute('aria-sort').slice(0, 1);
    if (w._find && (q.get('q') || q.get('from') || q.get('to'))) w._find(q.get('q'), q.get('from'), q.get('to'));
    if (s && s[0] !== t.dataset.sort0) t._sort(+s[1], s[2] === 'a' ? 'ascending' : 'descending');
    if (q.get('all') && w.querySelector('[data-all]')) w.querySelector('[data-all]').click();
    else if (/^[1-9]\d{0,3}$/.test(q.get('page') || '') && +q.get('page') <= Math.ceil(+w.querySelector('[data-pinfo]').dataset.total / 20)) w._show(+q.get('page'));
    if (t) t.tHead.addEventListener('click', function () { setTimeout(save, 0); }); var px = w.querySelector('[data-sort-proxy]'); if (px) px.addEventListener('click', function () { setTimeout(save, 0); });
  })();
  window.cwSave = save;
  function pg() { return [].filter.call(document.querySelectorAll('[data-paged]'), function (w) { return w.getClientRects().length; })[0]; }
  function put(p, k, v) { if (v) p.set(k, v); else p.delete(k); }
  function save() {
    var p = new URLSearchParams(location.search), w = pg(), c, o;
    if (w) {
      put(p, 'page', w._page > 1 && w._page); put(p, 'all', w._all && 1);
      if (w._cond) { c = w._cond(); put(p, 'q', c[0]); put(p, 'from', c[1]); put(p, 'to', c[2]); }
      o = w.querySelector('table[data-sortable] th[aria-sort]'); if (o) { var i = [].indexOf.call(o.parentNode.children, o), d = o.getAttribute('aria-sort').slice(0, 1); put(p, 'sort', i + d !== w.querySelector('table[data-sortable]').dataset.sort0 && i + d); }
    }
    put(p, 'est', ests.map(function (b) { return b.getAttribute('aria-pressed') === 'true' ? b.dataset.sc + '-' + b.dataset.estToggle : ''; }).filter(Boolean).join('.'));
    gs.forEach(function (g) { var v = val(on(g)); if (v === g._d0) p.delete(g.dataset.key); else p.set(g.dataset.key, v); });
    try { history.replaceState(history.state, '', location.pathname + (String(p) ? '?' + p : '') + location.hash); } catch (e) { /* 파일로 열어 주소를 못 바꾸는 브라우저 */ }
  }
  document.addEventListener('click', function (e) { if (e.target.closest('.cw-state button')) setTimeout(save, 0); });  /* 「처음 조건으로」 */
})();
/* ETF/ETN 순자산가치 추이: 고른 기간만큼 표와 그림을 함께 자름. 담은 기간(처음 날짜) 밖은 「자료 연결 후 표시」 (plan/phase-3/09) */
(function () {
  var head = document.querySelector('[data-nav-head]'); if (!head) return;
  var ds = head.querySelectorAll('input[type=date]'), d0 = [ds[0].value, ds[1].value], cur = d0.slice(), panes = [], note = null, q = new URLSearchParams(location.search);
  for (var n = head.nextElementSibling; n; n = n.nextElementSibling) if (/^nav-/.test(n.id)) panes.push(n);
  function day(s) { s = s.trim().replace(/\//g, '-'); return s.length === 8 ? '20' + s : s; }
  function nice(lo, hi) { if (hi === lo) hi = lo + 1; var raw = (hi - lo) / 4, p = Math.pow(10, Math.floor(Math.log10(raw))), st = [1, 2, 2.5, 5, 10].filter(function (s) { return s * p >= raw; })[0] * p, a = Math.floor(lo / st) * st, b = Math.ceil(hi / st) * st, t = []; for (var v = a; v <= b + st / 2; v += st) t.push(+v.toFixed(8)); return [a, b, t, st]; }
  function fmt(v, st) { var d = [0, 1, 2].filter(function (k) { return Math.abs(st * Math.pow(10, k) - Math.round(st * Math.pow(10, k))) < 1e-9; })[0]; if (d == null) d = 2; if (Math.abs(v) >= 1e4 && st >= 1e3) return (v / 1e4).toLocaleString('en-US', { minimumFractionDigits: st >= 1e4 ? 0 : 1, maximumFractionDigits: st >= 1e4 ? 0 : 1 }) + '만'; var r = v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }); return (/[1-9]/.test(r) ? r : r.replace('-', '')).replace('-', '−'); }
  function cut(svg, a, b) {  /* 생성기의 gchart 와 같은 자리 · 같은 눈금 규칙 */
    if (!svg._o) svg._o = { tip: svg.dataset.tip, geo: svg.dataset.geo, ys: svg.dataset.ys, html: svg.innerHTML };
    var o = svg._o; if (a === d0[0] && b === d0[1]) { svg.dataset.tip = o.tip; svg.dataset.geo = o.geo; svg.dataset.ys = o.ys; svg.innerHTML = o.html; return; }
    var d = JSON.parse(document.getElementById(o.tip).textContent), ix = d.x.map(function (_, i) { return i; }).filter(function (i) { var t = day(d.x[i]); return t >= a && t <= b; }); if (!ix.length) return;
    var x = ix.map(function (i) { return d.x[i]; }), bar = o.ys.split(';').map(function (y) { return y.split(',').length > 2; }), ss = d.s.map(function (s, k) { return { n: s.n, c: s.c, u: s.u, v: ix.map(function (i) { return s.v[i]; }), bar: bar[k], ax: bar[k] ? 'r' : 'l' }; });
    var W = svg.viewBox.baseVal.width, H = svg.viewBox.baseVal.height, L = 58, R = 48, T = 14, B = 26, sl = (W - L - R) / x.length, X = function (i) { return L + sl * (i + .5); }, sc = {};
    ['l', 'r'].forEach(function (k) { var vs = []; ss.forEach(function (s) { if (s.ax === k) { s.v.forEach(function (v) { if (v != null) vs.push(v); }); if (s.bar) vs.push(0); } }); if (vs.length) sc[k] = nice(Math.min.apply(0, vs), Math.max.apply(0, vs)); });
    var Y = function (v, k) { return T + (sc[k][1] - v) * (H - T - B) / (sc[k][1] - sc[k][0]); }, g = [];
    function tx(px, y, an, t) { g.push('<text x="' + px.toFixed(1) + '" y="' + y.toFixed(1) + '" font-size="11" fill="#66637A" text-anchor="' + an + '">' + t + '</text>'); }
    sc.l[2].forEach(function (t) { var y = Y(t, 'l').toFixed(1); g.push('<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y + '" y2="' + y + '" stroke="#F2F2F3"/>'); tx(L - 6, +y + 4, 'end', fmt(t, sc.l[3])); });
    if (sc.r) sc.r[2].forEach(function (t) { tx(W - 2, Y(t, 'r') + 4, 'end', fmt(t, sc.r[3]) + '%'); });
    var step = Math.max(1, Math.ceil(x.length / Math.min(7, Math.floor((W - L - R) / 48)))); x.forEach(function (t, i) { if ((x.length - 1 - i) % step === 0) tx(X(i), H - 6, 'middle', t.split('/').slice(-2).join('/')); });
    ss.forEach(function (s) {
      if (s.bar) { var bw = Math.max(Math.min(sl * .7, 26), W > 340 ? 3 : 2), z = Y(0, 'r'); s.v.forEach(function (v, i) { if (v == null) return; var y = Y(v, 'r'); g.push('<rect x="' + (X(i) - bw / 2 + .5).toFixed(1) + '" y="' + Math.min(y, z).toFixed(1) + '" width="' + Math.max(bw - 1, 1).toFixed(1) + '" height="' + Math.abs(z - y).toFixed(1) + '" fill="' + s.c + '"/>'); }); return; }
      var p = '', pen = false; s.v.forEach(function (v, i) { if (v == null) { pen = false; return; } p += (pen ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v, 'l').toFixed(1) + ' '; pen = true; });
      g.push('<path d="' + p + '" fill="none" stroke="' + s.c + '" stroke-width="1.8" stroke-linejoin="round"' + (/종가/.test(s.n) ? ' stroke-dasharray="5 4"' : '') + '/>'); if (x.length < 15) s.v.forEach(function (v, i) { if (v != null) g.push('<circle cx="' + X(i).toFixed(1) + '" cy="' + Y(v, 'l').toFixed(1) + '" r="3" fill="' + s.c + '"/>'); });
    });
    var id = o.tip + a + b, js = document.getElementById(id); if (!js) { js = document.createElement('script'); js.type = 'application/json'; js.id = id; js.textContent = JSON.stringify({ x: x, s: ss.map(function (s) { return { n: s.n, c: s.c, u: s.u, v: s.v }; }) }); document.body.appendChild(js); }
    svg.innerHTML = g.join(''); svg.dataset.tip = id; svg.dataset.geo = [X(0).toFixed(2), sl.toFixed(3), T, H - B, 1].join(',');
    svg.dataset.ys = ss.map(function (s) { var k = (H - T - B) / (sc[s.ax][1] - sc[s.ax][0]); return (T + sc[s.ax][1] * k).toFixed(2) + ',' + k + (s.bar ? ',1' : ''); }).join(';');
  }
  function go() {
    var a = ds[0].value, b = ds[1].value; if (!a || !b) return;
    if (a > b) { CW.toast('시작일이 종료일보다 늦습니다.'); ds[0].value = cur[0]; ds[1].value = cur[1]; return; }
    cur = [a, b]; if (note) note.remove(); note = null; var out = a < d0[0] || b > d0[1], left = 0;
    panes.forEach(function (p) {
      p.classList.toggle('cw-off', out); if (out) return; var k = 0;
      [].forEach.call(p.querySelectorAll('tbody tr'), function (r) { var t = day(r.cells[0].textContent); r.hidden = t < a || t > b; if (!r.hidden) k++; }); left += k;
      p.querySelectorAll('svg[data-tip]').forEach(function (s) { cut(s, a, b); });
      var no = p.querySelector('[data-nav-none]'); if (!no) { no = CW.state('empty', { text: '날짜를 바꿔 보세요.' }); no.dataset.navNone = ''; p.appendChild(no); } no.hidden = k > 0; no.style.display = k ? 'none' : ''; [].forEach.call(p.children, function (c) { if (c !== no) c.classList.toggle('cw-off', !k); });
    });
    if (out) { note = CW.waiting(a.replace(/-/g, '.') + ' ~ ' + b.replace(/-/g, '.'), function () { ds[0].value = d0[0]; ds[1].value = d0[1]; go(); }); head.after(note); }
    var p = new URLSearchParams(location.search); [['from', a, d0[0]], ['to', b, d0[1]]].forEach(function (k) { if (k[1] === k[2]) p.delete(k[0]); else p.set(k[0], k[1]); });
    try { history.replaceState(history.state, '', location.pathname + (String(p) ? '?' + p : '') + location.hash); } catch (e) { /* 파일로 열어 주소를 못 바꾸는 브라우저 */ }
    dispatchEvent(new Event('cw-relayout'));
  }
  [].forEach.call(ds, function (d) { d.addEventListener('change', go); });
  var re = /^20\d\d-\d\d-\d\d$/; if (re.test(q.get('from') || '')) ds[0].value = q.get('from'); if (re.test(q.get('to') || '')) ds[1].value = q.get('to'); if (ds[0].value !== d0[0] || ds[1].value !== d0[1]) go();
})();
/* 차트에 손대면 그 시점 숫자 (plan/phase-3/08): 마우스 · 손가락 · 키보드(← →). 숫자는 「데이터」 표와 같은 자료 */
(function () {
  var NS = 'http://www.w3.org/2000/svg', box = null, cur = null, data = {};
  function el(t, c, x) { var n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; }
  function sv(t, a) { var n = document.createElementNS(NS, t); Object.keys(a).forEach(function (k) { n.setAttribute(k, a[k]); }); return n; }
  function num(v) { return v.toLocaleString('en-US', Math.abs(v) >= 1000 ? { maximumFractionDigits: 0 } : { minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace('-', '−'); }
  function hide() { if (box) box.hidden = true; if (cur && cur._g) cur._g.remove(); if (cur) cur._g = cur._i = null; cur = null; }
  function show(s, i) {
    var d = data[s.dataset.tip] || (data[s.dataset.tip] = JSON.parse(document.getElementById(s.dataset.tip).textContent)), g = s.dataset.geo.split(',').map(Number), ys = s.dataset.ys.split(';').map(function (y) { return y.split(',').map(Number); });
    i = Math.max(0, Math.min(d.x.length - 1, i)); if (cur && cur !== s) hide(); if (cur === s && s._i === i) return;
    var has = d.s.map(function (o, k) { return { o: o, k: k, v: o.v[i] }; }).filter(function (r) { return r.v != null; }); if (!has.length) { hide(); return; }
    if (s._g) s._g.remove(); cur = s; s._i = i;
    var x = g[0] + g[1] * i, G = s._g = sv('g', { 'pointer-events': 'none' });
    if (g[4] && g[1] > 14) { G.appendChild(sv('rect', { x: x - g[1] / 2, y: g[2], width: g[1], height: g[3] - g[2], fill: '#1C1C3A', opacity: .06 })); }
    else G.appendChild(sv('line', { x1: x, x2: x, y1: g[2], y2: g[3], stroke: '#1C1C3A', 'stroke-opacity': .45 }));
    has.forEach(function (r) { if (Array.isArray(r.v) || ys[r.k][2]) return; G.appendChild(sv('circle', { cx: x, cy: ys[r.k][0] - ys[r.k][1] * r.v, r: 4, fill: r.o.c, stroke: '#fff', 'stroke-width': 2 })); });
    s.appendChild(G);
    if (!box) { box = document.body.appendChild(el('div', 'cw-tip num')); box.setAttribute('role', 'status'); }
    box.textContent = ''; box.appendChild(el('p', '', d.x[i])); var dl = box.appendChild(el('dl'));
    has.forEach(function (r) {
      var row = dl.appendChild(el('div')), dt = row.appendChild(el('dt')), key = dt.appendChild(el('i')); key.style.background = r.o.c; dt.appendChild(document.createTextNode(r.o.n));
      row.appendChild(el('dd', '', (Array.isArray(r.v) ? num(r.v[0]) + ' ~ ' + num(r.v[1]) : /^(천?주|천원|백만원)$/.test(r.o.u) ? Math.round(r.v).toLocaleString('en-US').replace('-', '−') : num(r.v)) + (r.o.u && !/%\)?$/.test(r.o.n) ? (r.o.u === '%' ? '' : ' ') + r.o.u : '')));
    });
    box.hidden = false;
    var m = s.getScreenCTM(), px = m.a * x + m.e, top = m.d * g[2] + m.f, W = document.documentElement.clientWidth, bw = box.offsetWidth, bh = box.offsetHeight, l = px + 14 + bw > W - 8 ? px - 14 - bw : px + 14;
    if (l < 8) { l = Math.max(8, Math.min(W - bw - 8, px - bw / 2)); top -= bh + 6; }  /* 폰: 옆에 자리가 없으면 위로 */
    box.style.left = l + 'px'; box.style.top = Math.max(8 + (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--co-top')) || 0), top) + 'px';
  }
  function at(s, e) { var m = s.getScreenCTM(), g = s.dataset.geo.split(',').map(Number); return Math.round(((e.clientX - m.e) / m.a - g[0]) / g[1]); }
  document.querySelectorAll('#content svg[data-tip]').forEach(function (s) {
    s.tabIndex = 0;
    s.addEventListener('pointermove', function (e) { show(s, at(s, e)); });
    s.addEventListener('pointerdown', function (e) { show(s, at(s, e)); });
    s.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') hide(); });
    s.addEventListener('focus', function () { if (s.matches(':focus-visible')) show(s, 1e9); });
    s.addEventListener('blur', hide);
    s.addEventListener('keydown', function (e) { var k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (k) { e.preventDefault(); show(s, (s._i == null ? 1e9 : s._i) + k); } else if (e.key === 'Escape') hide(); });
  });
  document.addEventListener('pointerdown', function (e) { if (!e.target.closest('svg[data-tip]')) hide(); });
  addEventListener('scroll', hide, { passive: true }); addEventListener('resize', hide);
})();
