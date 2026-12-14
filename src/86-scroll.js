  // ===================== 스크롤: 진행 · 현재 화 · 메뉴 숨김 · 자동 이어 읽기 =====================
  var lastTop = 0, ticking = false, curShown = -1;
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      var st = sc.scrollTop, vh = sc.clientHeight, i = curIndex(), it = chapters[i];
      if (it) {
        if (i !== curShown || topS.textContent !== it.title) {
          curShown = i; document.title = it.title;
          try { history.replaceState(null, '', it.ch.url); } catch (e) { }
          libTouch(it);
        }
        savePos(it, st);
      }
      var d = st - lastTop;
      if (Math.abs(d) > 6 && Date.now() - progScroll > 900 && !app.classList.contains('sheet')) setUI(false);
      lastTop = st;
      if (prefs.auto && st + vh > sc.scrollHeight - vh * 1.5) appendNext();
    });
  }
  sc.addEventListener('scroll', onScroll, { passive: true });

  // ---- 읽던 위치 기억 ----
  var POS = 'nvtrPos', posT = 0, posReady = false;
  function savePos(it, st) {
    if (!posReady || Date.now() - posT < 800) return; posT = Date.now();
    var P = gget(POS, {}) || {}; if (P.u) P = {}; // 예전 형식 정리
    P[it.ch.url] = st - it.sec.offsetTop;
    var k = Object.keys(P); while (k.length > 200) delete P[k.shift()];
    gset(POS, P);
  }
  function restorePos(item) {
    try {
      var P = gget(POS, {}) || {}, y = P.u ? (P.u === item.ch.url ? P.y : 0) : P[item.ch.url];
      if (y > 200) { progScroll = Date.now(); sc.scrollTop = item.sec.offsetTop + y; toast('읽던 위치로 돌아왔어요'); }
    } catch (e) { }
    posReady = true;
  }

