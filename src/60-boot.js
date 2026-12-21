
  var LIB_MSG = '';
  if (ON_SETTINGS) { renderSettings(); return; }
  if (MODE === 'button') { addLauncher(); return; }

  // ===================== 첫 화 =====================
  var first = null;
  if (LIB_ONLY) { } // 서재만: 이 페이지는 읽지 않음
  else if (VIA_HASH) { // 원본 페이지를 직접 연 경우: 본문을 스크립트로 늦게 그리는 사이트를 위해 잠시 기다림
    var w0 = Date.now(), wH = -1, wT = Date.now();
    while (Date.now() - w0 < 8000) {
      var bh = 0; try { var bb = findBody(document); bh = bb ? hanLen(lines(bb).join('')) : 0; } catch (e) { }
      if (bh !== wH) { wH = bh; wT = Date.now(); } // 광고 문구는 빼고, 본문 글자가 더 늘지 않을 때까지
      if (bh > 150 || (bh > 40 && Date.now() - wT > 1200) || (Date.now() - w0 > 2500 && bh >= 4 && Date.now() - wT > 1500)) break;
      await new Promise(function (ok) { setTimeout(ok, 400); });
    }
  }
  if (!LIB_ONLY) try {
    first = chapterFull(document, location.href);
    if (!VIA_HASH && hanLen(first.lines.join('')) < 200) throw new Error('not novel');
    if (first.pageImg) { // 그림 '다음 페이지' 버튼에 페이지 스크립트가 진짜 주소를 넣을 때까지 잠깐 (아래에서 사이트 타이머를 다 멈추기 전에)
      for (var wi = 0, h0 = first.next; wi < 5; wi++) {
        await new Promise(function (ok) { setTimeout(ok, 400); });
        try { var f2 = chapterFull(document, location.href); if (f2.next !== h0) { first = f2; break; } } catch (e) { }
      }
    }
  } catch (e) {
    if (VIA_HASH) { first = null; LIB_MSG = '이 페이지에서 소설 본문을 찾지 못해서 서재를 열었어요'; } // 본문이 없는 페이지: 번역해 둔 글은 볼 수 있게 서재로
    else { addLauncher(); return; } // 번역 탭에서 소설이 아닌 페이지로 이동한 경우: 평소처럼
  }

  // ---- 사이트 정리: 광고 타이머·팝업·스타일 제거 ----
  try { var mx = PW.setTimeout(function () { }, 0); for (var ti = 0; ti <= mx + 50; ti++) { PW.clearTimeout(ti); PW.clearInterval(ti); } } catch (e) { }
  try { if (typeof exportFunction === 'function') exportFunction(function () { return null; }, PW, { defineAs: 'open' }); } catch (e) { }
  [].slice.call(document.querySelectorAll('link[rel~="stylesheet"],style,iframe')).forEach(function (x) { x.remove(); });
  document.head.insertAdjacentHTML('beforeend', '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">');
  document.body.innerHTML = '';
  document.body.style.cssText = 'margin:0;padding:0;overflow:hidden;background:none';
  document.documentElement.style.cssText = 'overflow:hidden';
  document.title = '번역 중…';

