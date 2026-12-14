  // ===================== 시트: 보기 설정 =====================
  function buildPanel() {
    var h = '<div class="grab"></div><div class="hd"><h3>보기 설정</h3><button class="x" data-act="close" aria-label="닫기">' + I.x + '</button></div>';
    h += '<div class="thd"><span class="lb">테마</span><button class="undo" data-act="themeUndo">되돌리기</button><div class="seg">' +
      '<button data-act="tmode" data-v="d">낮</button><button data-act="tmode" data-v="n">밤</button><button data-act="tmode" data-v="a">자동</button></div></div>' +
      '<div class="swrow"></div><div class="swnm"></div>';
    var F = prefs.font === 'custom' ? { n: prefs.fontCustom || '직접 입력', f: (customFont() || {}).f } : (FONTS[prefs.font] || FONTS.pretendard);
    h += '<div class="lb">글자</div><div class="grpbox">' +
      '<button class="rowx" data-act="fontOpen"><span>글꼴</span><span class="rv" style="font-family:' + esc(F.f || '') + '">' + esc(F.n) + I.next + '</span></button>';
    function stepRow(s) {
      return '<div class="rowx"' + (s[0] === 'hla' ? ' data-only="dlg2"' : '') + '><span>' + s[1] + '</span><div class="ctl"><button data-act="step" data-v="' + s[0] + '" data-d="-1" aria-label="' + s[1] + ' 줄이기">−</button><b data-k="' + s[0] + '"></b><button data-act="step" data-v="' + s[0] + '" data-d="1" aria-label="' + s[1] + ' 늘리기">+</button></div></div>';
    }
    STEPS.forEach(function (s) { if (s[0] !== 'hla') h += stepRow(s); });
    h += '<div class="rowx"><span>정렬</span><div class="seg"><button data-act="just" data-v="1">양쪽</button><button data-act="just" data-v="0">왼쪽</button></div></div>' +
      '<button class="rowx" data-act="ind"><span>들여쓰기</span><i class="tg" data-k="ind"></i></button>' +
      '<div class="rowx"><span>대사 강조</span><div class="seg"><button data-act="dlg" data-v="0">끔</button><button data-act="dlg" data-v="1">색</button><button data-act="dlg" data-v="2">형광펜</button></div></div>' + stepRow(STEPS[STEPS.length - 1]) + '</div>';
    h += '<div class="lb">읽기</div><div class="grpbox">' +
      '<button class="rowx" data-act="autoNext"><span>이어 보기</span><i class="tg" data-k="auto"></i></button>' +
      '<div class="rowx"><span>미리 번역</span><div class="seg"><button data-act="pre" data-v="0">끔</button><button data-act="pre" data-v="1">앞부분</button><button data-act="pre" data-v="2">전체</button></div></div></div>';
    h += '<div class="grpbox lnk"><button class="rowx" data-act="retrans"><span>이 화 다시 번역</span>' + I.next + '</button>' +
      '<button class="rowx" data-act="gloss"><span>용어집</span>' + I.next + '</button>' +
      '<button class="rowx" data-act="api"><span>번역 설정</span>' + I.next + '</button>' +
      '<button class="rowx" data-act="reset"><span class="mutd">보기 설정 초기화</span></button></div>';
    pn.innerHTML = h;
  }
  function themeList(dk) {
    var ks = Object.keys(THEMES).filter(function (k) { return !!THEMES[k].dark === dk; });
    var pins = prefs.pins || [];
    return ks.filter(function (k) { return pins.indexOf(k) >= 0; }).concat(ks.filter(function (k) { return pins.indexOf(k) < 0; }));
  }
  function swHtml(k, sel) {
    var T = THEMES[k];
    return '<button class="tsw' + (sel ? ' sel' : '') + ((prefs.pins || []).indexOf(k) >= 0 ? ' pin' : '') + '" data-act="theme" data-v="' + k + '" aria-label="' + T.n + '" style="background:' + T.bg + ';color:' + T.fg + ';border-color:' + T.bd + '">가</button>';
  }
  function syncThemeRow() {
    var row = pn.querySelector('.swrow'); if (!row) return;
    var m = prefs.mode || 'a', cur = themeKey(), h = '';
    if (m === 'a') h = themeList(false).map(function (k) { return swHtml(k, k === prefs.dayT || k === cur); }).join('') + '<i class="sep2"></i>' + themeList(true).map(function (k) { return swHtml(k, k === prefs.nightT || k === cur); }).join('');
    else h = themeList(m === 'n').map(function (k) { return swHtml(k, k === cur); }).join('');
    var sl = row.scrollLeft; row.innerHTML = h; row.scrollLeft = sl;
    [].forEach.call(pn.querySelectorAll('[data-act=tmode]'), function (b) { b.classList.toggle('on', b.dataset.v === m); });
    var nm = pn.querySelector('.swnm'), D = THEMES[prefs.dayT] || THEMES.light, N = THEMES[prefs.nightT] || THEMES.dark;
    nm.textContent = (m === 'a' ? '낮 ' + D.n + ', 밤 ' + N.n : THEMES[cur].n) + ' (길게 누르면 고정)';
    var ub = pn.querySelector('.undo'); if (ub) ub.style.visibility = themeSnap && JSON.stringify(themeSnap) !== JSON.stringify([prefs.mode, prefs.dayT, prefs.nightT]) ? 'visible' : 'hidden';
  }
  function syncPanel() {
    syncThemeRow();
    [].forEach.call(pn.querySelectorAll('[data-act=pre]'), function (b) { b.classList.toggle('on', +b.dataset.v === +prefs.pre); });
    [].forEach.call(pn.querySelectorAll('[data-act=just]'), function (b) { b.classList.toggle('on', +b.dataset.v === +prefs.just); });
    [].forEach.call(pn.querySelectorAll('[data-act=dlg]'), function (b) { b.classList.toggle('on', +b.dataset.v === +prefs.dlg); });
    [].forEach.call(pn.querySelectorAll('[data-only=dlg2]'), function (r) { r.style.display = +prefs.dlg === 2 ? '' : 'none'; });
    [].forEach.call(pn.querySelectorAll('.tg'), function (g) { g.classList.toggle('on', !!prefs[g.dataset.k]); });
    STEPS.forEach(function (s) { var e = pn.querySelector('b[data-k=' + s[0] + ']'); if (e) e.textContent = s[5](prefs[s[0]]); });
  }
  // 글꼴 고르기: 종류별 탭, 이름을 그 글꼴로 보여 줌(보이는 것만 불러옴), 누르면 바로 적용
  var fontTab = null, fontIO = null;
  function openFonts() {
    pn.dataset.mode = 'font';
    if (!fontTab) fontTab = (FONTS[prefs.font] || {}).c || 'go';
    var h = '<div class="grab"></div><div class="hd"><button class="bk" data-act="fontBack" aria-label="뒤로">' + I.back + '</button><h3>글꼴</h3><button class="x" data-act="close" aria-label="닫기">' + I.x + '</button></div>' +
      '<div class="seg full">' + FCAT.map(function (c) { return '<button data-act="fontTab" data-v="' + c[0] + '" class="' + (c[0] === fontTab ? 'on' : '') + '">' + c[1] + '</button>'; }).join('') + '</div><div class="flist">';
    Object.keys(FONTS).filter(function (k) { return FONTS[k].c === fontTab; }).forEach(function (k) {
      var F = FONTS[k];
      h += '<button class="frow' + (prefs.font === k ? ' sel' : '') + '" data-act="font" data-v="' + k + '" style="font-family:' + esc(F.f) + '"><b>' + esc(F.n) + '</b><span>그는 천천히 고개를 들었다.</span>' + I.check + '</button>';
    });
    h += '</div><div class="lb">직접 입력</div><div class="urlrow"><input class="url fontin" type="text" value="' + esc(prefs.fontCustom || '') + '" placeholder="글꼴 이름 또는 파일 주소"><button class="go" data-act="fontCustom">적용</button></div>';
    pn.innerHTML = h; pn.scrollTop = 0;
    try { fontIO && fontIO.disconnect(); } catch (e) { }
    if (window.IntersectionObserver) {
      fontIO = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { loadFont(e.target.dataset.v); fontIO.unobserve(e.target); } }); }, { root: pn, rootMargin: '120px' });
      [].forEach.call(pn.querySelectorAll('.frow'), function (r) { fontIO.observe(r); });
    } else Object.keys(FONTS).forEach(function (k) { if (FONTS[k].c === fontTab) loadFont(k); });
  }
  function openSheet() { buildPanel(); pn.dataset.mode = 'set'; themeSnap = [prefs.mode, prefs.dayT, prefs.nightT]; syncPanel(); pn.scrollTop = 0; showSheet(); }
  function closeSheet() { dropLayer('sheet'); if (tmpTheme) { tmpTheme = null; applyPrefs(); } }

