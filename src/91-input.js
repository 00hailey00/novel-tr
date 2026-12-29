  // ===================== 탭 · 길게 누르기 처리 =====================
  // 사이트 스크립트가 클릭을 가로채도 동작하도록 window 단계에서 직접 받음
  function inUI(e) { var p = e.composedPath ? e.composedPath() : []; return p.indexOf(host) >= 0; }
  function pathOf(e) { var p = e.composedPath(), out = []; for (var i = 0; i < p.length; i++) { if (p[i] === host) break; out.push(p[i]); } return out; }
  function actTarget(e) { var p = pathOf(e); for (var i = 0; i < p.length; i++) if (p[i].dataset && p[i].dataset.act) return p[i]; return null; }
  function paraOf(e) {
    var p = pathOf(e);
    for (var i = 0; i < p.length; i++) {
      if (p[i].tagName === 'P' && p[i].parentNode && p[i].parentNode.classList && p[i].parentNode.classList.contains('grp')) return p[i];
      if (p[i].classList && p[i].classList.contains('grp')) { // 문단 사이 여백을 눌렀을 때: 가장 가까운 문단
        var best = null, bd = 1e9;
        [].forEach.call(p[i].children, function (c) { var r = c.getBoundingClientRect(), d = e.clientY < r.top ? r.top - e.clientY : e.clientY > r.bottom ? e.clientY - r.bottom : 0; if (d < bd) { bd = d; best = c; } });
        return bd < 40 ? best : null;
      }
    }
    return null;
  }
  function onInput(e) { return pathOf(e).some(function (n) { return n.tagName === 'INPUT' || n.tagName === 'TEXTAREA'; }); }
  var down = null, lastPtr = 0, lpT = null, lpFired = false;
  // 자판이 올라오면 아래 시트를 자판 위로 올림 (파이어폭스는 자판이 화면을 덮기만 하고 화면 크기를 안 줄여서)
  function fitKb() {
    var vv = window.visualViewport; if (!vv || !pn) return;
    var kb = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
    if (kb > 60) { pn.style.bottom = kb + 'px'; pn.style.maxHeight = Math.max(200, vv.height - 16) + 'px'; pn.style.paddingBottom = '16px'; }
    else { pn.style.bottom = ''; pn.style.maxHeight = ''; pn.style.paddingBottom = ''; }
  }
  if (window.visualViewport) { window.visualViewport.addEventListener('resize', fitKb); window.visualViewport.addEventListener('scroll', fitKb); }
  root.addEventListener('focusin', function (e) {
    var tg = e.composedPath && e.composedPath()[0];
    if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA') && pn.contains(tg)) [150, 400, 800].forEach(function (ms) { setTimeout(function () { fitKb(); try { tg.scrollIntoView({ block: 'nearest' }); } catch (x) { } }, ms); });
  }, true);
  root.addEventListener('focusout', function () { setTimeout(fitKb, 300); }, true);
  root.addEventListener('keydown', function (e) { // 태그 입력: 엔터로 추가
    var tg = e.composedPath && e.composedPath()[0];
    if (e.key === 'Enter' && tg && tg.classList && tg.classList.contains('tagin') && workId0) { e.preventDefault(); addTag(workId0, tg); }
    if (e.key === 'Enter' && tg && tg.classList && tg.classList.contains('namein') && workId0) { e.preventDefault(); tg._done = 1; renameWork(workId0, tg); }
    if (e.key === 'Escape' && tg && tg.classList && tg.classList.contains('namein') && workId0) { e.preventDefault(); tg._done = 1; openWork(workId0); }
  }, true);
  // ---- 전체화면: 주소창과 위쪽 상태 막대까지 숨김 (Fullscreen API). 번역 화면은 <html> 안의 고정 레이어라 전체화면에서도 그대로 보임 ----
  function fsOn() { return !!(document.fullscreenElement || document.mozFullScreenElement); }
  function fsFail(e) { console.error('[novel-tr] 전체화면 전환 실패:', e); toast('전체화면을 바꾸지 못했어요'); }
  function toggleFs() {
    var de = document.documentElement, r;
    try {
      if (fsOn()) r = (document.exitFullscreen || document.mozCancelFullScreen).call(document);
      else r = (de.requestFullscreen || de.mozRequestFullScreen).call(de, { navigationUI: 'hide' });
      if (r && r.catch) r.catch(fsFail);
    } catch (e) { fsFail(e); }
  }
  function fsSync() { // 버튼 모양을 지금 상태대로 (뒤로 가기 등으로 풀렸을 때도)
    var b = root.querySelector('.fsb'); if (!b) return;
    var on = fsOn(); b.innerHTML = (on ? I.fullx + '기본 화면' : I.full + '전체화면'); b.setAttribute('aria-pressed', on ? 'true' : 'false');
  }
  document.addEventListener('fullscreenchange', fsSync); document.addEventListener('mozfullscreenchange', fsSync);
  if (!(document.documentElement.requestFullscreen || document.documentElement.mozRequestFullScreen)) { var fb0 = root.querySelector('.fsb'); if (fb0) fb0.disabled = true; }
  function unpress() { [].forEach.call(root.querySelectorAll('.press'), function (n) { n.classList.remove('press'); }); }
  function fire(e) {
    var t = actTarget(e);
    if (t) { act(t.dataset.act, t); return; }
    if (onInput(e) || app.classList.contains('sheet') || app.classList.contains('page')) return;
    if (tts.on) { var tp = paraOf(e); if (tp && tp.classList.contains('tr')) { ttsFrom(tp); return; } } // 듣는 중: 탭한 문단부터 다시 읽기
    var sel = String(window.getSelection ? getSelection() : '');
    if (!sel) setUI(!app.classList.contains('ui'));
  }
  // 아래 창 손잡이(또는 제목 줄)를 끌어서: 아래로 내리면 닫기, 위로 올리면 크게
  var sdrag = null;
  function sheetGrab(e) {
    if (!app.classList.contains('sheet')) return false;
    var ps = pathOf(e), hit = false;
    for (var i = 0; i < ps.length; i++) {
      var n = ps[i]; if (n === pn) break;
      if (n.tagName === 'BUTTON' || n.tagName === 'INPUT' || n.tagName === 'TEXTAREA') return false;
      if (n.classList && (n.classList.contains('grab') || n.classList.contains('hd'))) hit = n.classList.contains('grab') ? 'grab' : hit || 'hd';
    }
    return ps.indexOf(pn) >= 0 ? hit : false;
  }
  window.addEventListener('pointerdown', function (e) {
    if (!inUI(e)) return;
    if (sheetGrab(e)) { e.stopImmediatePropagation(); sdrag = { y: e.clientY, t: Date.now(), h: pn.offsetHeight, dy: 0, grab: sheetGrab(e) === 'grab' }; if (e.cancelable) e.preventDefault(); pn.classList.add('drag'); try { e.target.setPointerCapture && e.target.setPointerCapture(e.pointerId); } catch (x) { } return; }
    e.stopImmediatePropagation();
    down = { x: e.clientX, y: e.clientY, t: Date.now() }; lpFired = false; clearTimeout(lpT);
    var p = paraOf(e), wk = pageMode === 'lib' && app.classList.contains('page') && !app.classList.contains('sheet') ? pathOf(e).filter(function (n) { return n.classList && (n.classList.contains('tile') || n.classList.contains('cont')) && n.dataset.id; })[0] : null;
    var swb = app.classList.contains('sheet') ? pathOf(e).filter(function (n) { return n.classList && n.classList.contains('tsw'); })[0] : null;
    if (swb) { lpT = setTimeout(function () { lpFired = true; buzz(); var k = swb.dataset.v, P = prefs.pins || (prefs.pins = []), at = P.indexOf(k); if (at >= 0) P.splice(at, 1); else P.unshift(k); savePrefs(); syncThemeRow(); toast(at >= 0 ? THEMES[k].n + ' 고정을 풀었어요' : THEMES[k].n + '을(를) 맨 앞에 고정했어요'); }, 480); }
    else if (wk) { wk.classList.add('press'); lpT = setTimeout(function () { lpFired = true; wk.classList.remove('press'); buzz(); openWork(wk.dataset.id); }, 480); }
    else if (p && !app.classList.contains('sheet')) lpT = setTimeout(function () { lpFired = true; buzz(); openPara(p); }, 480);
  }, true);
  window.addEventListener('pointermove', function (e) {
    if (sdrag) {
      e.stopImmediatePropagation(); var dy = e.clientY - sdrag.y; sdrag.dy = dy;
      if (dy >= 0) { pn.style.transform = 'translateY(' + dy + 'px)'; pn.style.maxHeight = ''; }
      else { pn.style.transform = ''; pn.style.maxHeight = Math.min(viewH() - 12, sdrag.h - dy) + 'px'; }
      return;
    }
    if (!down || !inUI(e)) return;
    if (Math.abs(e.clientX - down.x) > 10 || Math.abs(e.clientY - down.y) > 10) { clearTimeout(lpT); unpress(); }
  }, true);
  function viewH() { var vv = window.visualViewport; return Math.round(vv ? vv.height : window.innerHeight); } // 주소창·자판을 뺀 실제로 보이는 높이
  function endDrag(cancel) {
    var d = sdrag; sdrag = null; if (!d) return;
    pn.classList.remove('drag'); pn.style.transform = ''; pn.style.maxHeight = '';
    var v = d.dy / Math.max(1, Date.now() - d.t); lastPtr = Date.now();
    if (cancel) return;
    if (d.dy > 110 || (d.dy > 30 && v > 0.5)) { if (pn.classList.contains('full') && d.dy < 260 && v < 0.9) pn.classList.remove('full'); else closeSheet(); }
    else if (d.dy < -40) pn.classList.add('full');
    else if (Math.abs(d.dy) < 6 && d.grab) pn.classList.toggle('full'); // 손잡이를 톡 치면 크게/원래대로
  }
  window.addEventListener('pointerup', function (e) {
    if (sdrag) { e.stopImmediatePropagation(); endDrag(); return; }
    if (!inUI(e)) return;
    e.stopImmediatePropagation(); clearTimeout(lpT); unpress();
    if (lpFired) { lpFired = false; down = null; lastPtr = Date.now(); return; }
    if (!down || Math.abs(e.clientX - down.x) > 12 || Math.abs(e.clientY - down.y) > 12 || Date.now() - down.t > 800) { down = null; return; }
    down = null; lastPtr = Date.now(); fire(e);
  }, true);
  window.addEventListener('pointercancel', function (e) { if (sdrag) { endDrag(); return; } if (inUI(e)) { clearTimeout(lpT); down = null; e.stopImmediatePropagation(); } }, true);
  ['click', 'touchend'].forEach(function (type) {
    window.addEventListener(type, function (e) {
      if (!inUI(e)) return;
      e.stopImmediatePropagation();
      var t0 = e.composedPath && e.composedPath()[0]; if (type === 'click' && t0 && t0.download) return; // 파일 저장 링크
      if (type === 'click') { if (!onInput(e)) e.preventDefault(); if (Date.now() - lastPtr > 700) fire(e); }
    }, true);
  });
  ['touchstart', 'mousedown', 'mouseup'].forEach(function (type) {
    window.addEventListener(type, function (e) { if (inUI(e)) e.stopImmediatePropagation(); }, true);
  });
  window.addEventListener('contextmenu', function (e) { if (inUI(e)) { e.stopImmediatePropagation(); if (!onInput(e)) e.preventDefault(); } }, true); // 입력칸은 길게 눌러 선택, 복사, 붙여넣기가 되게

  // 광고 스크립트가 새로 끼워 넣는 요소 제거
  function sweep(n) {
    if (n.nodeType === 1 && n !== host && !n.__nvKeep && !/^(HEAD|BODY|META|TITLE|LINK)$/.test(n.tagName)) n.remove();
  }
  [].slice.call(document.body.children).forEach(sweep);
  [].slice.call(document.documentElement.children).forEach(sweep);
  var mo = new MutationObserver(function (ms) { ms.forEach(function (m) { [].slice.call(m.addedNodes).forEach(sweep); }); });
  mo.observe(document.body, { childList: true });
  mo.observe(document.documentElement, { childList: true });

  // 설정 페이지에서 돌아오면 바로 반영
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState !== 'visible') return;
    if (syncPrefs()) { applyPrefs(); if (!prefs.pre) stopPre(); else kickPre(); }
    if (cfWait) { cfWait = false; tocFail = {}; if (pageMode === 'toc') renderToc(); } // 사이트에서 사람인지 확인을 통과하고 돌아옴
    chapters.forEach(function (it) {
      if (it.failed && /설정|API 40[13]/.test(it.sec.textContent) && orReady(cfg())) { delete pending[it.ch.url]; show(it.ch, it); }
      // 화면이 꺼졌다 켜진 경우: 2분 넘게 진행이 없던 번역은 바로 이어서 다시 시도
      else if (!it.done && !it.failed && it.P && Date.now() - Math.max(it.P.lastProg || 0, it.P.t0 || 0) > 120000) restartTranslate(it);
    });
  });
  applyPrefs();
  try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () { if ((prefs.mode || 'a') === 'a') applyPrefs(); }); } catch (e) { }
  if (first) show(first).then(function (it) { if (it && it.done) setTimeout(function () { restorePos(it); }, 50); else posReady = true; });
  else { posReady = true; document.title = '서재'; renderLib(); if (LIB_MSG) toast(LIB_MSG); } // 번역할 페이지 없이: 서재에서 번역해 둔 글 고르기
  setTimeout(function () { try { packOld(); } catch (e) { } }, 8000);
  libAll(); if (gget('libRestore', 0)) setTimeout(function () { restoreLib(false); }, 3000);
  if (!gget('hintUI', 0)) { gset('hintUI', 1); setTimeout(function () { toast('화면을 탭하면 메뉴가, 문단을 길게 누르면 다시 번역이 나와요'); }, 1200); }

