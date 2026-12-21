  // ===== 원본 페이지: 떠 있는 '번역' 버튼 =====
  // 사이트별 버튼 표시: 'on'(항상) · 'off'(숨김) · 없음(자동 감지)
  function siteKey() { return location.hostname.replace(/^www\./, ''); }
  function siteMode() { return (gget('sites', {}) || {})[siteKey()]; }
  function setSiteMode(m) { var S = gget('sites', {}) || {}; if (m) S[siteKey()] = m; else delete S[siteKey()]; gset('sites', S); }
  function hanCount(t) { var m = t.match(/[㐀-鿿]/g); return m ? m.length : 0; }
  // 영어 페이지는 기사·블로그와 구별하려고 '화' 표시(주소나 제목의 chapter, ch.12, episode)가 있을 때만
  function looksLikeEnNovel(all) {
    if (latLen(all.slice(0, 60000)) < 2000) return null;
    var cue = /chapter|chap[-_.]?\d|\/ch[-_]?\d|episode|\/c\d+\b/i.test(location.pathname) ||
      /\b(chapter|ch\.?\s*\d|episode)\b/i.test((document.title || '') + ' ' + ((document.querySelector('h1,h2') || {}).textContent || ''));
    if (!cue) return null;
    var body = null; try { body = findBody(document); } catch (e) { }
    if (!body) return null;
    var t = body.textContent, la = latLen(t);
    return la >= 1500 && la / Math.max(1, t.replace(/\s/g, '').length) > 0.6 ? body : null;
  }
  function looksLikeNovel() {
    var all = (document.body && document.body.textContent || '').slice(0, 300000);
    if (hanCount(all) < 400) return looksLikeEnNovel(all); // 중국어가 거의 없으면 영어 소설인지만 봄
    var body = null; try { body = findBody(document); } catch (e) { }
    if (!body) return null;
    var t = body.textContent, hn = hanCount(t);
    return hn >= 250 && hn / Math.max(1, t.replace(/\s/g, '').length) > 0.3 ? body : null;
  }
  function openReader() { gset('launch', { h: location.hostname, t: Date.now() }); window.open(location.href.split('#')[0] + '#nvtr' + Date.now(), READER); }
  function openLibrary() { gset('launch', { h: location.hostname, t: Date.now(), lib: 1 }); window.open(location.href.split('#')[0] + '#nvtrlib', READER); } // 번역 버튼을 꾹 누르면: 이 페이지는 두고 서재만
  function addMenus(shown, show) {
    if (typeof GM_registerMenuCommand !== 'function') return;
    try {
      GM_registerMenuCommand('이 페이지 번역하기', openReader);
      GM_registerMenuCommand('서재 열기', openLibrary);
      var m = siteMode();
      if (m !== 'on') GM_registerMenuCommand('이 사이트에서 번역 버튼 항상 보이기', function () { setSiteMode('on'); show(true); });
      if (m !== 'off') GM_registerMenuCommand('이 사이트에서 번역 버튼 숨기기', function () { setSiteMode('off'); show(false); });
      if (m) GM_registerMenuCommand('이 사이트 버튼 표시를 자동 감지로', function () { setSiteMode(null); location.reload(); });
    } catch (e) { }
  }
  function addLauncher() {
    var mode = siteMode(), h = null;
    function show(on) {
      if (!on) { if (h) h.remove(); h = null; return; }
      if (!h) h = makeLauncher();
    }
    addMenus(false, show);
    if (mode === 'off') return;
    if (mode === 'on') { show(true); return; }
    // 자동 감지: 늦게 그려지는 사이트도 있어서 몇 번 다시 확인
    var done = false, t0 = Date.now(), pend = null;
    function hanNow() { var b = document.body; return b ? hanCount((document.title || '') + (b.innerText || b.textContent || '').slice(0, 4000)) : 0; }
    function check() { pend = null; if (done) return; if (looksLikeNovel()) { done = true; mo3.disconnect(); show(true); } }
    var mo3 = new MutationObserver(function () {
      if (done || pend) return;
      if (Date.now() - t0 > 15000) { mo3.disconnect(); return; }
      pend = setTimeout(check, 600);
    });
    if (document.body) mo3.observe(document.body, { childList: true, subtree: true, characterData: true });
    check(); setTimeout(check, 2000); setTimeout(check, 6000); setTimeout(function () { mo3.disconnect(); }, 15500);
    // 글은 다 떴는데 한자가 거의 없는 페이지(한국어·영어 사이트 등)는 3초 뒤 감시를 멈춤
    setTimeout(function () { var b = document.body; if (!done && b && (b.innerText || '').length > 500 && hanNow() < 20 && !/chapter|chap[-_.]?\d|\/ch[-_]?\d|episode/i.test(location.pathname + ' ' + document.title)) { done = true; mo3.disconnect(); } }, 3000);
  }
  function makeLauncher() {
    // '번역' 알약 버튼: 어느 사이트 색에도 묻히지 않게 짙은 유리색, 끌어서 옮기면 가까운 쪽 가장자리에 붙고 위치를 기억
    var h = document.createElement('div'), pos = gget('lpos', null) || { s: 'r', y: 0.72 };
    function place() {
      var vh = window.innerHeight, y = Math.max(70, Math.min(vh - 120, pos.y * vh));
      h.style.cssText = 'position:fixed;top:' + y + 'px;' + (pos.s === 'l' ? 'left' : 'right') + ':12px;z-index:2147483646;transition:opacity .25s,transform .25s';
    }
    place();
    var r = h.attachShadow({ mode: 'closed' });
    r.innerHTML = '<style>button{all:initial;box-sizing:border-box;display:flex;align-items:center;gap:7px;height:44px;padding:0 17px 0 14px;border-radius:999px;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:none;' +
      'background:rgba(30,31,36,.92);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);border:1px solid rgba(255,255,255,.1);' +
      'box-shadow:0 6px 18px rgba(0,0,0,.22),0 1px 3px rgba(0,0,0,.18),inset 0 1px 0 rgba(255,255,255,.06);transition:transform .15s;' +
      'font:600 14.5px/1 -apple-system,"Pretendard Variable",Pretendard,"Noto Sans KR",sans-serif;letter-spacing:-.01em;color:#f4f4f5}' +
      'button{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}button:active{transform:scale(.94)}svg{width:18px;height:18px;fill:none;stroke:#a9c4ff;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex:none}</style>' +
      '<button aria-label="번역"><svg viewBox="0 0 24 24"><path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/></svg>번역</button>';
    var b = r.querySelector('button'), down = null, drag = false, lpT = 0, lpDone = false;
    function go() { openReader(); }
    b.addEventListener('pointerdown', function (e) {
      down = { x: e.clientX, y: e.clientY, t: h.getBoundingClientRect().top }; drag = false; lpDone = false;
      try { b.setPointerCapture(e.pointerId); } catch (x) { } e.stopPropagation();
      clearTimeout(lpT); lpT = setTimeout(function () { // 꾹 누름(0.6초, 끌지 않음): 서재
        if (!down || drag) return;
        lpDone = true; try { navigator.vibrate && navigator.vibrate(15); } catch (x) { }
        openLibrary();
      }, 600);
    }, true);
    b.addEventListener('contextmenu', function (e) { e.preventDefault(); e.stopPropagation(); }, true);
    b.addEventListener('pointermove', function (e) {
      if (!down) return;
      if (!drag && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 12) { drag = true; clearTimeout(lpT); }
      if (drag) { h.style.transition = 'none'; h.style.top = Math.max(10, Math.min(window.innerHeight - 54, down.t + e.clientY - down.y)) + 'px'; h.style.left = (e.clientX - h.offsetWidth / 2) + 'px'; h.style.right = 'auto'; }
    }, true);
    b.addEventListener('pointerup', function (e) {
      e.stopPropagation(); e.preventDefault();
      clearTimeout(lpT);
      if (down && drag) { pos = { s: e.clientX < window.innerWidth / 2 ? 'l' : 'r', y: h.getBoundingClientRect().top / window.innerHeight }; gset('lpos', pos); place(); }
      else if (down && !lpDone) go();
      down = null; drag = false;
    }, true);
    b.addEventListener('pointercancel', function () { clearTimeout(lpT); if (drag) place(); down = null; drag = false; }, true);
    b.addEventListener('click', function (e) { e.stopPropagation(); e.preventDefault(); }, true);
    // 읽느라 아래로 스크롤하는 동안은 옅게, 멈추거나 위로 올리면 다시 또렷하게
    var lastY = window.scrollY, idle = 0;
    window.addEventListener('scroll', function () {
      var y = window.scrollY;
      if (y > lastY + 4) { h.style.opacity = '.35'; h.style.transform = 'scale(.9)'; } else if (y < lastY - 4) { h.style.opacity = ''; h.style.transform = ''; }
      lastY = y; clearTimeout(idle); idle = setTimeout(function () { h.style.opacity = ''; h.style.transform = ''; }, 1200);
    }, { passive: true });
    window.addEventListener('resize', function () { if (!drag) place(); });
    (document.body || document.documentElement).appendChild(h);
    // 광고 스크립트가 버튼을 지우면 다시 붙임
    // (페이지 전체가 아니라 html과 body의 바로 아래만 지켜봄: 광고가 많은 사이트에서도 가볍게)
    var mo2 = new MutationObserver(function () {
      if (document.body && ob !== document.body) { ob = document.body; mo2.observe(ob, { childList: true }); }
      if (!h.isConnected && h.__keep) (document.body || document.documentElement).appendChild(h);
    }), ob = document.body;
    h.__keep = 1; mo2.observe(document.documentElement, { childList: true }); if (ob) mo2.observe(ob, { childList: true });
    var rm = h.remove.bind(h); h.remove = function () { h.__keep = 0; mo2.disconnect(); rm(); };
    return h;
  }

