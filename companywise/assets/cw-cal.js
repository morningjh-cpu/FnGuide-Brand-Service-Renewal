/* 어닝스캘린더 (plan/phase-3/07 4단계). 조건 → 주소 → CW.query('calendar', { from, to }) → 월간 · 주간
   조건: view month · week / date 보고 있는 날 / only all · up · down · none (당기순이익 기준)
   답: { days: { 'YYYY-MM-DD': { n, up, down, ev } } }. ev 없음 = 건수만 있음, 날짜 없음 = 아직 담지 않은 날
   ev 한 건: [기업명, 코드 · 업종, 기간, 투자의견, 목표주가, [[연결|개별, [[항목, 컨센서스, 잠정치, 괴리율]…]]…], 1 서프라이즈 · -1 쇼크 · 0 비교 자료 없음, 이름 옆 표시] */
(function () {
  var w = document.querySelector('[data-cw-cal]'); if (!w) return;
  var W = '일월화수목금토', FIRST = '2026-10-01', KIND = { all: '전체', up: '어닝서프라이즈', down: '어닝쇼크', none: '비교 자료 없음' };  /* FIRST = 처음 여는 달. 실제 자료를 연결하면 오늘로 */
  var box = w.querySelector('[data-cal-box]'), ttl = w.querySelector('[data-cal-title]'), msg = w.querySelector('[data-cal-msg]'), dlg = document.querySelector('[data-cal-dlg]'), S = read(), run = 0;
  function el(t, c, x) { var n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; }
  function btn(c, x, f) { var b = el('button', c, x); b.type = 'button'; b.addEventListener('click', f); return b; }
  function D(s) { var p = s.split('-'); return new Date(+p[0], p[1] - 1, +p[2]); }
  function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function add(s, n) { var d = D(s); d.setDate(d.getDate() + n); return iso(d); }
  function md(s) { var d = D(s); return d.getMonth() + 1 + '월 ' + d.getDate() + '일'; }
  function today() { return iso(new Date()); }
  function sun(s) { return add(s, -D(s).getDay()); }
  function read() {
    var q = new URLSearchParams(location.search), d = q.get('date') || '', o = q.get('only');
    return { view: q.get('view') === 'week' ? 'week' : 'month', date: /^20\d\d-\d\d-\d\d$/.test(d) && iso(D(d)) === d ? d : FIRST, only: KIND[o] ? o : 'all' };
  }
  function go(o) {
    Object.keys(o).forEach(function (k) { S[k] = o[k]; });
    var q = new URLSearchParams(location.search); q.set('view', S.view); q.set('date', S.date); if (S.only === 'all') q.delete('only'); else q.set('only', S.only);
    history.pushState(null, '', '?' + q); draw();
  }
  function range() {
    if (S.view === 'week') { var a = sun(S.date); return [a, add(a, 6)]; }
    var d = D(S.date); return [iso(new Date(d.getFullYear(), d.getMonth(), 1)), iso(new Date(d.getFullYear(), d.getMonth() + 1, 0))];
  }
  function move(k) {
    if (S.view === 'week') { go({ date: add(S.date, 7 * k) }); return; }
    var d = D(S.date); go({ date: iso(new Date(d.getFullYear(), d.getMonth() + k, 1)) });
  }
  function toWeek() {  /* 월간 → 주간: 보던 날이 있으면 그 주, 이 달에 오늘이 있으면 이번 주, 아니면 일정이 가장 많은 주 (사용자 12-23: 10월은 10.25 ~ 10.31) */
    var r = range(), t = today(), f = S.date, sum = {}, top = 0;
    if (f === r[0] && t >= r[0] && t <= r[1]) f = t;
    else if (f === r[0] && last) Object.keys(last).sort().forEach(function (k) { var a = sun(k); sum[a] = (sum[a] || 0) + last[k].n; if (sum[a] > top) { top = sum[a]; f = a < r[0] ? r[0] : a; } });
    go({ view: 'week', date: f });
  }
  var last = null, cnt = false;  /* cnt: 건수만 있는 달 */
  function count(x) { return !x ? 0 : S.only === 'all' ? x.n : S.only === 'none' ? x.n - x.up - x.down : x[S.only]; }
  function pick(x) { return x.ev.filter(function (e) { return S.only === 'all' || e[6] === { up: 1, down: -1, none: 0 }[S.only]; }); }

  function tip(e) {  /* 기업명에 마우스를 올리면: 컨센서스 · 잠정치 · 괴리율 요약 (원본 말풍선) */
    var o = [e[0] + ' ' + e[7] + ' · ' + e[2]];
    e[5].forEach(function (g) { g[1].slice(0, 2).forEach(function (r) { if (r[1] || r[2]) o.push(g[0] + ' ' + r[0] + ': 컨센서스 ' + (r[1] || '—') + ' · 잠정치 ' + (r[2] || '—') + ' · 괴리율 ' + (r[3] ? r[3] + '%' : '—')); }); });
    if (o.length === 1) o.push('등록된 컨센서스 · 잠정치 없음'); return o.join('\n');
  }
  /* 말풍선: 마우스를 올리거나 키보드 초점이 가면 바로. Esc · 스크롤 · 벗어나면 닫힘 */
  var tb = document.body.appendChild(el('div', 'cal-tip num no-print')); tb.hidden = true; tb.setAttribute('aria-hidden', 'true');
  function tipOn(b) {
    tb.textContent = ''; b._tip.split('\n').forEach(function (l, i) { tb.appendChild(el('p', i ? '' : 'cal-tip-t', l)); }); tb.hidden = false;
    var r = b.getBoundingClientRect(), h = tb.offsetHeight, W = document.documentElement.clientWidth; tb.style.left = Math.max(8, Math.min(r.left, W - tb.offsetWidth - 8)) + 'px'; tb.style.top = (r.bottom + 6 + h > innerHeight ? Math.max(8, r.top - h - 6) : r.bottom + 6) + 'px';
  }
  function tipOff() { tb.hidden = true; }
  function own(e) { var b = e.target.closest && e.target.closest('[data-cal-ev]'); return b && b._tip ? b : null; }
  w.addEventListener('mouseover', function (e) { var b = own(e); if (b && matchMedia('(hover: hover)').matches) tipOn(b); else tipOff(); }); w.addEventListener('mouseleave', tipOff);
  w.addEventListener('focusin', function (e) { var b = own(e); if (b && b.matches(':focus-visible')) tipOn(b); }); w.addEventListener('focusout', tipOff); w.addEventListener('click', tipOff);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') tipOff(); }); addEventListener('scroll', tipOff, { passive: true });
  function item(e, rich) {
    var li = el('li', (rich ? '' : 'truncate ') + (e[6] > 0 ? 'text-up' : e[6] < 0 ? 'text-down' : 'text-ink-2')), b = btn('w-full text-left', null, function () { detail(e); }), nm = rich ? el('span', 'cal-nm') : b;
    b.dataset.calEv = ''; b.setAttribute('aria-haspopup', 'dialog'); if (e[6]) { var mk = el('span', 'cal-mk', e[6] > 0 ? '▲' : '▼'); mk.setAttribute('aria-hidden', 'true'); nm.appendChild(mk); } nm.appendChild(el('span', 'cal-name', e[0])); nm.appendChild(document.createTextNode(' ')); nm.appendChild(el('span', 'cal-basis', e[7])); b._tip = tip(e); b.setAttribute('aria-description', b._tip);
    if (rich) {
      b.appendChild(nm); var g = e[5][0] ? e[5][0][1] : [], some = false;
      g.slice(0, 2).forEach(function (r) {  /* 영업이익 · 순이익: 잠정치와 괴리율 */
        if (!r[2] && !r[3]) return; some = true; var p = el('span', 'cal-v'), v = r[3] ? (/^[−+]/.test(r[3]) || !parseFloat(r[3]) ? '' : '+') + r[3] + '%' : '';
        p.appendChild(el('span', 'k', r[0])); p.appendChild(el('span', 'num', r[2] || '—')); p.appendChild(el('span', 'g num ' + (v[0] === '−' ? 'text-down' : v[0] === '+' ? 'text-up' : ''), v)); b.appendChild(p);
      });
      if (!some) b.appendChild(el('span', 'cal-v', '잠정치 없음'));
    }
    li.appendChild(b); return li;
  }
  function cell(s, x, out) {
    var wk = S.view === 'week', n = count(x), max = wk ? 8 : 4, dt = D(s), c = el('div', 'cal-d min-h-[132px] border-t border-l border-surface-2 p-2' + (out ? ' bg-surface/50' : '') + (n || wk && !x ? '' : ' cal-0') + (s === today() ? ' cal-now' : '')), h = el('div', 'flex justify-between items-center'), day;
    if (wk || out) day = el('span', 'num text-[13px] ' + (out ? 'text-ink-3' : 'font-semibold'), dt.getDate());
    else { day = btn('cal-day num text-[13px] font-semibold', dt.getDate(), function () { go({ view: 'week', date: s }); }); day.setAttribute('aria-label', md(s) + ' 주간 보기'); day.title = '주간 보기'; }
    day.dataset.w = W[dt.getDay()]; if (s === today()) day.setAttribute('aria-current', 'date'); h.appendChild(day);
    if (n || cnt && x && !out) h.appendChild(el('span', 'text-[12px] text-ink-3 num', n.toLocaleString() + '건')); c.appendChild(h); if (out) return c;
    if (!x) { if (wk) c.appendChild(el('p', 'cal-none', '자료 연결 후 표시')); return c; }
    if (!n) return c;
    if (!x.ev) {  /* 건수만 있는 날 */
      var p = el('p', 'cal-sum'); [['서프라이즈', x.up, 'text-up', 'up'], ['쇼크', x.down, 'text-down', 'down'], ['비교 자료 없음', x.n - x.up - x.down, 'text-ink-2', 'none']].forEach(function (k) { if (k[1] && (S.only === k[3] || S.only === 'all' && k[3] !== 'none')) p.appendChild(el('span', k[2], k[0] + ' ' + k[1])); }); c.appendChild(p); return c;
    }
    var ul = el('ul', 'grid gap-0.5 mt-1.5 text-[12px] leading-[1.45]'), ev = pick(x);
    ev.forEach(function (e, i) { var li = item(e, wk); if (i >= max) { li.dataset.calX = ''; li.hidden = true; } ul.appendChild(li); });
    if (ev.length > max) {
      var lab = '+' + (ev.length - max) + '개사 더 보기', a = el('li', 'cal-action'), b = btn('', lab, function () {
        var open = b.getAttribute('aria-expanded') !== 'true', ex = ul.querySelectorAll('[data-cal-x]'); [].forEach.call(ex, function (l) { l.hidden = !open; });
        b.setAttribute('aria-expanded', open); b.textContent = open ? '접기' : lab; b.setAttribute('aria-label', md(s) + ' ' + b.textContent); ul.scrollTop = 0;
        if (open && b.matches(':focus-visible')) ex[0].querySelector('button').focus(); else (open ? ex[0] : b).scrollIntoView({ block: 'nearest' });
      });
      b.dataset.calMore = ''; b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-label', md(s) + ' ' + lab); a.appendChild(b); ul.appendChild(a);
    }
    c.appendChild(ul); return c;
  }
  function draw() {
    var r = range(), me = ++run, wk = S.view === 'week', a = r[0].split('-'), b = r[1].split('-');
    ttl.textContent = wk ? a.join('.') + ' ~ ' + (a[0] === b[0] ? b.slice(1) : b).join('.') : a[0] + '.' + a[1];
    w.querySelectorAll('[data-cal-view]').forEach(function (x) { x.setAttribute('aria-pressed', x.dataset.calView === S.view); });
    w.querySelectorAll('[data-cal-only]').forEach(function (x) { x.setAttribute('aria-pressed', x.dataset.calOnly === S.only); });
    w.querySelector('[data-cal-go="-1"]').setAttribute('aria-label', wk ? '이전 주' : '이전 달'); w.querySelector('[data-cal-go="1"]').setAttribute('aria-label', wk ? '다음 주' : '다음 달');
    w.querySelector('[data-cal-unit]').hidden = !wk;
    var slow = setTimeout(function () { if (me === run) { box.textContent = ''; box.appendChild(CW.state('loading', { lines: 8 })); } }, 200);
    CW.query('calendar', { from: r[0], to: r[1] }).then(function (q) {
      if (me !== run) return; clearTimeout(slow); paint(r, q.days || {}, wk);
    }, function () {
      if (me !== run) return; clearTimeout(slow); last = null; msg.textContent = ''; box.textContent = ''; box.appendChild(CW.state('error', { actions: [{ label: '다시 시도', click: draw }] }));
    });
  }
  function paint(r, days, wk) {
    last = days; cnt = Object.keys(days).some(function (k) { return !days[k].ev; }); box.textContent = ''; var keys = Object.keys(days), sum = 0, k;
    keys.forEach(function (k) { sum += count(days[k]); });
    if (!keys.length) { msg.textContent = ''; box.appendChild(CW.waiting(ttl.textContent + ' 실적 발표 일정', function () { go({ date: FIRST, only: 'all' }); })); return; }
    msg.textContent = '총 ' + sum.toLocaleString() + '건';
    var from = sun(r[0]), to = add(sun(r[1]), 6), full = wk && [from, to].some(function (s) { return count(days[s]); }), g = el('div', 'cal min-w-[880px] grid ' + (wk ? 'cal-week' + (full ? ' cal-full' : '') : 'grid-cols-7') + ' border-r border-b border-surface-2');
    for (k = 0; k < 7; k++) {  /* 머리줄: 스크롤해도 위에 붙음(site.css .cal-h). 주간은 요일 · 날짜 · 건수를 함께 (사용자 12-23, 와이즈리포트 이벤트 일정 참고) */
      var hue = k === 0 ? 'text-up' : k === 6 ? 'text-down' : '', hd = el('div', 'cal-h text-[13px] ' + (wk ? 'cal-hw' : 'py-2 text-center ' + (hue || 'text-ink-3')), wk ? null : W[k]); g.appendChild(hd); if (!wk) continue;
      var hs = add(from, k), hn = count(days[hs]), l2 = el('div', 'flex items-center justify-between gap-1'), dd = el('span', 'num font-semibold ' + hue, hs.slice(5).replace('-', '.')); if (hs === today()) { hd.classList.add('cal-hn'); dd.setAttribute('aria-current', 'date'); }
      hd.appendChild(el('span', hue || 'text-ink-3', W[k])); l2.appendChild(dd); if (hn) l2.appendChild(el('span', 'num text-[12px] text-ink-3', hn.toLocaleString() + '건')); hd.appendChild(l2);
    }
    for (var s = from; s <= to; s = add(s, 1)) g.appendChild(cell(s, days[s], s < r[0] || s > r[1]));
    var o = el('div', 'overflow-x-auto'); o.appendChild(g); box.appendChild(o);
    if (!sum) { var z = el('div', 'cal-zero'); z.appendChild(el('p', '', (wk ? '이 주에는 ' : '이 달에는 ') + (S.only === 'all' ? '' : KIND[S.only] + ' ') + '실적 발표 일정이 없습니다.')); box.insertBefore(z, o); near(z, r); }
  }

  /* 빈 주 · 달: 앞뒤 두 달 안에서 가장 가까운 발표일로 가는 단추 */
  function near(z, r) {
    var me = run, mid = S.view === 'week' ? add(r[0], 3) : r[0];
    CW.query('calendar', { from: add(r[0], -62), to: add(r[1], 62) }).then(function (q) {
      if (me !== run) return; var ds = Object.keys(q.days || {}).filter(function (k) { return count(q.days[k]); }).sort(function (a, b) { return Math.abs(D(a) - D(mid)) - Math.abs(D(b) - D(mid)); });
      if (ds.length) z.appendChild(btn('cw-btn', '가까운 발표일 보기 · ' + md(ds[0]), function () { go({ date: ds[0] }); }));
    }, function () {});
  }

  /* 기업명을 누르면 실적 내용 판 */
  function detail(e) {
    function val(v) { return v || '—'; }
    dlg.querySelector('h2').textContent = e[0]; dlg.querySelector('[data-k=sub]').textContent = e[1] + ' · ' + e[2] + ' · 단위 억원, %';
    dlg.querySelector('[data-k=op]').textContent = val(e[3]); dlg.querySelector('[data-k=tp]').textContent = val(e[4]);
    var b = dlg.querySelector('[data-k=tb]'); b.textContent = '';
    if (!e[5].some(function (g) { return g[1].some(function (r) { return r.slice(1).some(Boolean); }); })) b.appendChild(el('p', 'mt-4 rounded-lg bg-surface px-3 py-4 text-[14px] text-ink-2 text-center', '아직 등록된 컨센서스와 잠정치가 없습니다.'));
    else {
      e[5].forEach(function (g) {
        var t = el('table', 'tbl w-full mt-4'), h = t.createTHead().insertRow(), tb = t.createTBody(); t.setAttribute('aria-label', e[0] + ' 실적 (' + g[0] + ')');
        [g[0], '컨센서스', '잠정치', '괴리율 %'].forEach(function (x, i) { var c = el('th', i ? 'r' : '', x); c.scope = 'col'; h.appendChild(c); });
        g[1].forEach(function (r) {
          var tr = tb.insertRow(), n = el('th', '', r[0]); n.scope = 'row'; tr.appendChild(n);
          r.slice(1).forEach(function (v, i) { var gap = i === 2 && v; tr.appendChild(el('td', 'r num' + (gap ? (v.charAt(0) === '−' ? ' text-down' : parseFloat(v) > 0 ? ' text-up' : '') : ''), /Yo|Qo/.test(r[0]) && i === 2 ? '' : val(v))); });
        });
        b.appendChild(t);
      });
      b.appendChild(el('p', 'note mt-3', e[6] ? '달력의 색은 순이익 괴리율 기준(영업이익과 방향이 다를 수 있음)' : '순이익을 비교할 자료가 없어 달력에서 회색으로 보임'));
    }
    var cd = e[1].split(' ')[0]; dlg.querySelector('[data-k=go]').href = 'c-a.html' + (cd === '005930' ? '' : '?cmp_cd=' + encodeURIComponent(cd));
    dlg.showModal();
  }
  dlg.addEventListener('click', function (e) { if (e.target === dlg || e.target.closest('[data-cal-close]')) dlg.close(); });

  w.addEventListener('click', function (e) {
    var b = e.target.closest('[data-cal-go],[data-cal-today],[data-cal-view],[data-cal-only]'); if (!b) return; var k = b.dataset;
    if (k.calGo) move(+k.calGo); else if (k.calOnly) go({ only: k.calOnly }); else if (k.calView) { if (k.calView !== S.view) k.calView === 'week' ? toWeek() : go({ view: 'month' }); } else go({ date: today() });
  });
  addEventListener('popstate', function () { S = read(); draw(); });
  draw();
})();
