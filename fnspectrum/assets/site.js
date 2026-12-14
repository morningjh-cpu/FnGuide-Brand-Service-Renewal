/* FnSpectrum 시안 공통 동작 (QuantiWise 사이트 것 + D 스타일 상자) */
document.documentElement.classList.add('js');

// 주요기능 탭: 클릭 · 화살표 키
document.querySelectorAll('[data-tabs]').forEach(function (root) {
  var tabs = [].slice.call(root.querySelectorAll('[role=tab]'));
  var panels = [].slice.call(root.querySelectorAll('[role=tabpanel]'));
  function show(i, focus) {
    tabs.forEach(function (t, j) { var on = i === j; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; panels[j].hidden = !on; });
    if (focus) tabs[i].focus();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { show(i); });
    t.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); show((i + 1) % tabs.length, true); }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); show((i - 1 + tabs.length) % tabs.length, true); }
    });
  });
  show(0);
});

// 강점 이름: 2.6초마다 하나씩, 누르면 고정
document.querySelectorAll('[data-names]').forEach(function (root) {
  var bs = [].slice.call(root.querySelectorAll('.names button'));
  var out = root.querySelector('[data-names-desc]');
  var i = 0, timer;
  function pick(k) { bs.forEach(function (b, j) { b.setAttribute('aria-pressed', j === k); }); out.textContent = bs[k].dataset.d; i = k; }
  bs.forEach(function (b, k) { b.addEventListener('click', function () { clearInterval(timer); pick(k); }); });
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) timer = setInterval(function () { pick((i + 1) % bs.length); }, 2600);
});

// 나타나기
var io = new IntersectionObserver(function (es) {
  es.forEach(function (e) {
    if (!e.isIntersecting) return;
    var kids = e.target.querySelectorAll('.rv');
    [].forEach.call(kids.length ? kids : [e.target], function (k, n) { setTimeout(function () { k.classList.add('in'); }, n * 80); });
    io.unobserve(e.target);
  });
}, { threshold: .12 });
document.querySelectorAll('[data-reveal]').forEach(function (s) { io.observe(s); });

// 굴리면 머리 그림자
var hdr = document.querySelector('.hdr');
if (hdr) addEventListener('scroll', function () { hdr.classList.toggle('scrolled', scrollY > 4); }, { passive: true });

// D: 펀드유형 분류 — 종류 고르기 · 칸 누르면 이름 보임
document.querySelectorAll('[data-ftype]').forEach(function (root) {
  var segs = [].slice.call(root.querySelectorAll('.seg [role=tab]'));
  var boards = [].slice.call(root.querySelectorAll('[data-board]'));
  var out = root.querySelector('[data-ftype-out]');
  function board(i) { segs.forEach(function (s, j) { s.setAttribute('aria-selected', i === j); s.tabIndex = i === j ? 0 : -1; boards[j].hidden = i !== j; });
    var first = boards[i].querySelector('button'); if (first) cell(first); else out.textContent = boards[i].dataset.text; }
  function cell(b) { root.querySelectorAll('.sbox button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); out.textContent = b.dataset.name; }
  segs.forEach(function (s, i) { s.addEventListener('click', function () { board(i); });
    s.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') { e.preventDefault(); board((i + 1) % segs.length); segs[(i + 1) % segs.length].focus(); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); var k = (i - 1 + segs.length) % segs.length; board(k); segs[k].focus(); } }); });
  root.querySelectorAll('.sbox button').forEach(function (b) { b.addEventListener('click', function () { cell(b); }); });
  board(0);
});

// 사용자 인증 및 다운로드 모달 (스크립트가 없으면 버튼이 지금 신청 쪽으로 감)
(function () {
  var dlg = document.getElementById('download-modal');
  if (!dlg || !dlg.showModal) return;
  var form = dlg.querySelector('#dl-form'), steps = dlg.querySelectorAll('.dl-step'), opener = null;
  function step(name) { [].forEach.call(steps, function (s) { s.hidden = s.dataset.step !== name; }); }
  function open(e) { e.preventDefault(); opener = e.currentTarget; step('form'); dlg.showModal(); dlg.scrollTop = 0; form.querySelector('input').focus(); }
  document.querySelectorAll('[data-open-download]').forEach(function (a) { a.addEventListener('click', open); });
  dlg.addEventListener('close', function () { if (opener) opener.focus(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });  // 바깥 누르면 닫힘
  dlg.querySelectorAll('[data-close]').forEach(function (b) { b.addEventListener('click', function () { dlg.close(); }); });
  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/, TEL = /^[0-9]{10,11}$/;
  function check(inp) {
    var v = inp.value.trim(), ok = true, f = inp.closest('.fld'), h = f.querySelector('.hint');
    if (inp.required && !v) ok = false;
    else if (v && inp.type === 'email') ok = EMAIL.test(v);
    else if (v && inp.type === 'tel') ok = TEL.test(v.replace(/-/g, ''));
    f.classList.toggle('err', !ok); inp.setAttribute('aria-invalid', !ok);
    h.textContent = ok ? h.dataset.hint : (v ? '형식을 확인해 주세요. ' : '꼭 입력해 주세요. ') + h.dataset.hint;
    return ok;
  }
  form.querySelectorAll('input').forEach(function (i) { i.addEventListener('blur', function () { if (i.value || i.closest('.fld').classList.contains('err')) check(i); }); });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var bad = [].filter.call(form.querySelectorAll('input'), function (i) { return !check(i); });
    if (bad.length) { bad[0].focus(); return; }
    form.querySelectorAll('input').forEach(function (i) { var d = dlg.querySelector('[data-show=' + i.name + ']'); d.textContent = i.value.trim() || '-'; });
    step('confirm'); dlg.scrollTop = 0; dlg.querySelector('[data-confirm-title]').focus();
  });
  dlg.querySelector('[data-edit]').addEventListener('click', function () { step('form'); form.querySelector('input').focus(); });
  // [개발] 계속 신청하기 → form 값을 /fng/serviceinfo_quantiwiseDownloadResult 로 POST. 이 화면은 보내지 않고 닫기만 함
  dlg.querySelector('[data-send]').addEventListener('click', function () { dlg.close(); });
  // 주소 끝이 #download 면 열린 채로 (안내 메일 · 공유 링크용)
  if (location.hash === '#download') { step('form'); dlg.showModal(); }
})();

// 사용자 인증 로그인 창 (DS 딤드 모달, 사용자 12-14): 열기 · 닫기(X·취소·바탕·Esc) · 빈 칸 알림 · 비밀번호 보기
(function () {
  var dlg = document.getElementById('login-modal'); if (!dlg) return;
  var form = dlg.querySelector('form'), err = dlg.querySelector('#lg-err'), opener = null;
  var done = dlg.querySelector('#lg-done');
  function reset() { form.hidden = false; done.hidden = true; dlg.setAttribute('aria-labelledby', 'lg-title'); var c = done.querySelector('[data-copy]'); c.classList.remove('done'); c.querySelector('[data-copy-t]').textContent = '복사'; }
  done.querySelector('[data-copy]').addEventListener('click', function () {  // 인증키 복사
    var b = this, key = done.querySelector('[data-key]').textContent;
    function ok() { b.classList.add('done'); b.querySelector('[data-copy-t]').textContent = '복사됨'; done.querySelector('[data-copy-live]').textContent = '인증키를 복사했습니다.'; }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(key).then(ok, fallback); else fallback();
    function fallback() { var r = document.createRange(); r.selectNodeContents(done.querySelector('[data-key]')); var s = getSelection(); s.removeAllRanges(); s.addRange(r); try { document.execCommand('copy'); ok(); } catch (e) {} }
  });
  done.querySelector('[data-dl]').addEventListener('click', function (e) { e.preventDefault(); });  // [개발] 설치파일 주소 연결
  function clearErr() { err.hidden = true; dlg.querySelectorAll('.lg-in').forEach(function (b) { b.classList.remove('is-error'); b.querySelector('input').removeAttribute('aria-invalid'); }); }
  document.querySelectorAll('[data-open-login]').forEach(function (b) {
    b.addEventListener('click', function (e) { e.preventDefault(); opener = b; reset(); clearErr(); form.reset(); dlg.showModal(); dlg.querySelector('#lg-id').focus(); });
  });
  dlg.querySelectorAll('[data-close]').forEach(function (b) { b.addEventListener('click', function () { dlg.close(); }); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });  // 바탕(가림 막) 누르면 닫힘
  dlg.addEventListener('close', function () { if (opener) opener.focus(); });
  dlg.querySelectorAll('.lg-in input').forEach(function (i) { i.addEventListener('input', clearErr); });
  var eye = dlg.querySelector('[data-eye]'), pw = dlg.querySelector('#lg-pw');
  eye.addEventListener('click', function () { var show = pw.type === 'password'; pw.type = show ? 'text' : 'password';
    eye.setAttribute('aria-pressed', show); eye.setAttribute('aria-label', show ? '비밀번호 숨기기' : '비밀번호 보기');
    eye.querySelector('[data-eye-off]').hidden = show; eye.querySelector('[data-eye-on]').hidden = !show; pw.focus(); });
  form.addEventListener('submit', function (e) {
    e.preventDefault(); clearErr();
    var empty = [].filter.call(form.querySelectorAll('input[required]'), function (i) { return !i.value.trim(); });
    if (empty.length) {
      empty.forEach(function (i) { i.closest('.lg-in').classList.add('is-error'); i.setAttribute('aria-invalid', 'true'); });
      err.textContent = empty.length === 2 ? 'ID와 비밀번호를 입력해 주세요.' : (empty[0].id === 'lg-id' ? 'ID를 입력해 주세요.' : '비밀번호를 입력해 주세요.');
      err.hidden = false; empty[0].focus(); return;
    }
    // [개발] 여기서 계정 확인 → 틀리면 err 에 「ID 또는 비밀번호가 맞지 않습니다. 다시 확인해 주세요.」. 시안은 무엇을 넣든 성공으로 이어 감 (사용자 12-14)
    form.hidden = true; done.hidden = false; dlg.setAttribute('aria-labelledby', 'lg-done-title'); done.querySelector('#lg-done-title').focus();
  });
})();
