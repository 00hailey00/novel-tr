(async function () {
  'use strict';
  var READER = 'nvtrReader';
  var SETTINGS_URL = 'https://00hailey00.github.io/novel-tr/settings.html';

  // ---- GM 저장소 (사이트가 지울 수 없는 확장 프로그램 전용 저장소) ----
  function gget(k, d) { try { var v = GM_getValue(k); return v === undefined || v === null ? d : v; } catch (e) { return d; } }
  function gset(k, v) { try { GM_setValue(k, v); } catch (e) { } }
  function gdel(k) { try { GM_deleteValue(k); } catch (e) { } }
  function gxhr(o) {
    return new Promise(function (res, rej) {
      var x = {};
      for (var k in o) if (k !== '_box' && k !== 'first' && k !== 'idle' && k !== 'onbytes') x[k] = o[k];
      // 폰이 잠들거나 탭이 뒤로 가면 요청이 소리 없이 사라져 시간 초과 알림조차 안 올 때가 있어서, 따로 시계를 둠
      // 조금씩 받는 요청(o.idle): 첫 글자까지 o.first, 그 뒤로는 o.idle 동안 아무것도 안 오면 끊음
      var done = false, h = null, wd = null, seen = 0;
      function arm(ms) { clearTimeout(wd); wd = setTimeout(function () { fin(rej, new Error('응답이 너무 오래 걸려요 (시간 초과)')); try { h && h.abort && h.abort(); } catch (e) { } }, ms); }
      arm(o.idle ? (o.first || 90000) : (o.timeout || 60000) + 10000);
      function fin(f, v) { if (done) return; done = true; clearTimeout(wd); f(v); }
      if (o.idle || o.onbytes) x.onprogress = function (r) {
        var t = r && typeof r.responseText === 'string' ? r.responseText : '', n = t.length || (r && r.loaded) || 0;
        if (n > seen) { seen = n; if (o.idle) arm(o.idle); if (o.onbytes) o.onbytes(t); }
      };
      x.onload = function (r) { fin(res, r); };
      x.onerror = function () { fin(rej, new Error('네트워크 오류')); };
      x.ontimeout = function () { fin(rej, new Error('응답이 너무 오래 걸려요 (시간 초과)')); };
      x.onabort = function () { fin(rej, new Error('요청이 취소됐어요')); };
      try { h = GM_xmlhttpRequest(x); if (o._box) o._box.abort = function () { try { h && h.abort && h.abort(); } catch (e) { } fin(rej, new Error('요청이 취소됐어요')); }; } catch (e) { fin(rej, e); }
    });
  }
  var PW = window.wrappedJSObject || window; // 페이지 쪽 window (광고 타이머·팝업 정리용)

  // 설정 페이지는 아래의 상수들이 다 준비된 뒤(60-boot.js)에 그림. 여기서 바로 그리면 HEDGE_MS 같은 값이 아직 비어 있음
  var ON_SETTINGS = location.href.indexOf(SETTINGS_URL) === 0;
  var VIA_HASH = location.hash.indexOf('#nvtr') === 0;
  var LIB_ONLY = location.hash === '#nvtrlib'; // 번역할 페이지 없이 서재만 (설정 페이지의 '번역해 둔 글 보기', 번역 버튼 꾹 누르기)
  // 사이트가 주소 뒤의 #nvtr를 지워 버리는 경우(구글 등): 방금 '번역하기'를 누른 같은 사이트 탭이면 그 표시로 봄
  if (VIA_HASH && window.name === READER) gdel('launch');
  else if (!VIA_HASH && window.name === READER) {
    var lch = gget('launch', null);
    if (lch && Date.now() - lch.t < 20000 && lch.h === location.hostname) { VIA_HASH = true; if (lch.lib) LIB_ONLY = true; gdel('launch'); }
  }
  if (LIB_ONLY) ON_SETTINGS = false;
  var MODE = (VIA_HASH || window.name === READER) ? 'reader' : 'button';
  if (MODE === 'reader') {
    window.name = READER;
    try { history.replaceState(null, '', location.href.replace(/#nvtr.*$/, '')); } catch (e) { }
  }
  if (window.__nvtrRan) return;
  window.__nvtrRan = 1;

