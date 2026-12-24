/* 랭킹정보 3쪽 (plan/phase-3/07 2단계). 조건 → 주소 → CW.query('rank', 조건) → 표
   조건: gubun 1 시장별 · 2 업종별 · 3 지표별 / sec 업종 코드 / sch 지표 1~7 / fin 재무구분 / sort 지표 칸 1~ / dir desc · asc / page
   답: { total 전체 건수, top 정렬한 지표의 가장 큰 값(막대 기준), rows: [코드, 기업명, 결산연월, 지표…, 주재무제표] }. */
(function () {
  var w = document.querySelector('[data-cw-rank]'); if (!w) return;
  var G = +w.dataset.cwRank, SIZE = 20, DEF = { fin: 'MAIN', sec: G === 1 ? 'IKS001' : 'G0', sch: G === 3 ? '0' : '1', sort: '1', dir: 'desc', page: '1' };
  var SCH = {
    0: ['지표', '%, 배', ['부채비율', '유보율', '매출액증가율', 'EPS증가율', 'ROE', 'PER', 'PBR']],
    1: ['재무지표', '억원', ['자산총계', '매출액', '영업이익', '당기순이익']], 2: ['수익성지표', '%', ['영업이익률', '순이익률', 'ROE', 'ROA']],
    3: ['성장성지표', '%', ['총자산증가율', '매출액증가율', '영업이익증가율', '순이익증가율']], 4: ['안정성지표', '%', ['부채비율', '순차입금비율', '유동비율', '당좌비율']],
    5: ['활동성지표', '비율', ['총자산회전율', '매출채권회전율', '재고자산회전율', '매입채무회전율']], 6: ['가치지표', '배', ['PER', 'PBR', 'PSR', 'EV/EBITDA']],
    7: ['컨센서스', '%, 배', ['투자의견', '목표주가괴리율', 'EPS컨센서스상승률', 'PER']]
  };
  var sel = { fin: w.querySelector('[name=fin]'), sec: w.querySelector('[name=sec]') }, segs = [].slice.call(w.querySelectorAll('[data-cw-set]'));
  var tb = w.querySelector('tbody'), tpl = tb.rows[0].cloneNode(true), ths = [].slice.call(w.querySelectorAll('th[data-col]')), sub = w.querySelector('[data-cw-sub]'), xls = w.querySelector('[data-cw-excel]');
  var S = read(), view = CW.view(w);

  function ok(k, v) {
    if (k === 'fin') return [].some.call(sel.fin.options, function (o) { return o.value === v; });
    if (k === 'sec') return sel.sec ? [].some.call(sel.sec.options, function (o) { return o.value === v; }) : v === 'IKS001' || v === 'IKQ001';
    if (k === 'sch') return G === 3 ? v === '0' : /^[1-7]$/.test(v);
    if (k === 'sort') return /^[1-7]$/.test(v);
    return k === 'dir' ? v === 'desc' || v === 'asc' : /^[1-9]\d{0,4}$/.test(v);
  }
  function read() {
    var q = new URLSearchParams(location.search), s = {};
    Object.keys(DEF).forEach(function (k) { var v = q.get(k); s[k] = v != null && ok(k, v) ? v : DEF[k]; });
    if (+s.sort > SCH[s.sch][2].length) s.sort = '1';
    return s;
  }
  function write() {
    var q = new URLSearchParams(location.search);
    Object.keys(DEF).forEach(function (k) { if (S[k] === DEF[k]) q.delete(k); else q.set(k, S[k]); });
    var u = location.pathname + (String(q) ? '?' + q : ''); try { history.pushState(null, '', u); } catch (e) { /* 파일로 열어 주소를 못 바꾸는 브라우저 */ }
  }
  function params(page, size) { return { gubun: G, sec: S.sec, sch: +S.sch, fin: S.fin, sort: +S.sort, dir: S.dir, page: page || +S.page, size: size || SIZE }; }
  function change(o, focus) { S = Object.assign({}, S, { page: '1' }, o); write(); draw(focus); }
  function num(v, i) {
    if (v == null || +v === 0) return '—';  /* 원본: 0 과 빈값은 비움 */
    var d = G === 3 && i ? 2 : 1; return (+Math.abs(v).toFixed(d)).toLocaleString('en-US', { minimumFractionDigits: d });  /* toFixed: 끝자리가 원본과 같게 */
  }
  function head() {
    var c = SCH[S.sch][2];
    ths.forEach(function (th) {
      var i = +th.dataset.col, b = th.querySelector('button'), on = i === +S.sort;
      b.firstChild.textContent = c[i - 1];
      if (on) th.setAttribute('aria-sort', S.dir === 'asc' ? 'ascending' : 'descending'); else th.removeAttribute('aria-sort');
    });
    sub.textContent = c[S.sort - 1] + (S.dir === 'asc' ? ' 작은 순' : ' 큰 순') + ' · 최근 결산 기준 · 단위 ' + SCH[S.sch][1];
  }
  function row(r, no, top) {
    var tr = tpl.cloneNode(true), c = SCH[S.sch][2], n = c.length, a = tr.cells[1].querySelector('a');
    tr.cells[0].textContent = no; a.textContent = r[1]; a.href = 'c-a.html' + (r[0] === '005930' ? '' : '?cmp_cd=' + encodeURIComponent(r[0]));
    for (var i = 0; i < n; i++) {
      var td = tr.cells[i + 2], v = r[i + 3], t = num(v, i), sg = /증가율|상승률|괴리율/.test(c[i]) && t !== '—', s = document.createElement('span');
      s.className = 'num' + (t === '—' ? ' text-ink-3' : v < 0 ? ' text-neg' : '');
      s.textContent = t === '—' ? t : (v < 0 ? '−' : sg ? '+' : '') + t; td.textContent = ''; td.appendChild(s); var on = i + 1 === +S.sort; td.style.fontWeight = on ? 600 : ''; td.classList.toggle('rk-on', on);
      if (on && top > 0 && t !== '—') { var k = document.createElement('span'), f = document.createElement('i'); k.className = 'rk-bar'; k.setAttribute('aria-hidden', 'true'); f.style.width = Math.max(0, Math.min(100, v / top * 100)) + '%'; k.appendChild(f); td.appendChild(k); }
    }
    tr.cells[n + 2].textContent = r[n + 3]; return tr;
  }
  function draw(focus) {
    sel.fin.value = S.fin; if (sel.sec) sel.sec.value = S.sec;
    segs.forEach(function (b) { b.setAttribute('aria-pressed', S[b.dataset.cwSet] === b.dataset.v); });
    view.what = [S.fin === 'MAIN' ? '' : sel.fin.selectedOptions[0].text, sel.sec ? sel.sec.selectedOptions[0].text : S.sec === 'IKS001' ? 'KOSPI' : 'KOSDAQ', S.sch === '0' ? '' : SCH[S.sch][0], +S.page > 1 ? S.page + '쪽' : '', S.sort === '1' && S.dir === 'desc' ? '' : SCH[S.sch][2][S.sort - 1] + (S.dir === 'asc' ? ' 작은 순' : ' 큰 순')].filter(Boolean).join(' · ');
    view.back = function () { change({ sort: '1', dir: 'desc' }, true); };
    view.run(function () { return CW.query('rank', params()); }, function (r) {
      var pages = Math.ceil(r.total / SIZE) || 1;
      if (r.total && +S.page > pages) { S.page = String(pages); draw(focus); return false; }
      head(); xls.disabled = !r.rows.length;
      view.info(!r.total ? '' : '총 ' + r.total.toLocaleString() + '개사' + (pages > 1 ? ' · ' + S.page + ' / ' + pages + '쪽' : ''));
      var top = r.rows.some(function (x) { return x[+S.sort + 2] < 0; }) ? 0 : r.top;  /* 음수가 섞인 쪽은 막대 없음 */
      tb.textContent = ''; r.rows.forEach(function (x, i) { tb.appendChild(row(x, (S.page - 1) * SIZE + i + 1, top)); });
      view.pager(+S.page, pages, function (p) { S.page = String(p); write(); draw(true); });
      return r.total;
    }, focus, { text: '재무구분' + (G === 1 ? '이나 시장' : '이나 업종') + '을 바꿔 보세요.', actions: [{ label: '처음 조건으로', click: function () { change(DEF, true); } }] });
  }

  ['fin', 'sec'].forEach(function (k) { if (sel[k]) sel[k].addEventListener('change', function () { var o = {}; o[k] = sel[k].value; change(o); }); });
  segs.forEach(function (b) { b.addEventListener('click', function () { var o = { sort: '1', dir: 'desc' }; o[b.dataset.cwSet] = b.dataset.v; if (S[b.dataset.cwSet] !== b.dataset.v) change(o); }); });
  ths.forEach(function (th) { th.querySelector('button').addEventListener('click', function () { var i = th.dataset.col; change({ sort: i, dir: S.sort === i && S.dir === 'desc' ? 'asc' : 'desc' }); }); });
  addEventListener('popstate', function () { S = read(); draw(); });
  draw();
})();
