  // ---- 뒤로 가기: 열린 창을 위에서부터 하나씩 닫음 ----
  // layers: 지금 열린 층(아래→위). 층이 하나라도 있으면 기록(history)에 '층' 칸을 하나 둠
  var layers = [], hasEntry = false, skipPop = 0, lastBack = 0;
  var RAW = {
    ui: function () { app.classList.remove('ui'); },
    page: function () { app.classList.remove('page'); },
    sheet: function () { app.classList.remove('sheet'); if (holdP) holdP.classList.remove('hold'); }
  };
  function pushLayer(n) {
    if (layers.indexOf(n) < 0) layers.push(n);
    if (!hasEntry) { try { history.pushState({ nvL: 1 }, '', location.href); hasEntry = true; } catch (e) { } }
  }
  function dropLayer(n) {
    var i = layers.indexOf(n);
    if (i < 0) { RAW[n](); return; }
    layers.splice(i).reverse().forEach(function (x) { RAW[x](); });
    if (!layers.length && hasEntry) setTimeout(function () {
      if (!layers.length && hasEntry) { hasEntry = false; skipPop++; history.back(); }
    }, 60);
  }
  function syncUrl() { try { var it = chapters[curIndex()]; if (it) history.replaceState(history.state, '', it.ch.url); } catch (e) { } }
  window.addEventListener('popstate', function () {
    setTimeout(syncUrl, 0); // 기록을 옮기면 주소가 예전 화로 돌아가므로 지금 화로 맞춤
    if (skipPop > 0) { skipPop--; return; }
    if (hasEntry) {
      hasEntry = false;
      if (layers.length) RAW[layers.pop()]();
      if (layers.length) { try { history.pushState({ nvL: 1 }, '', location.href); hasEntry = true; } catch (e) { } }
      return;
    }
    // 아무 창도 없을 때: 실수로 번역 화면을 나가지 않게 한 번 더 확인
    if (Date.now() - lastBack < 2000) { try { window.close(); } catch (e) { } setTimeout(function () { history.back(); }, 150); return; }
    lastBack = Date.now(); toast('한 번 더 누르면 닫힙니다');
    try { history.pushState({ nvB: 1 }, '', location.href); } catch (e) { }
  });
  try { history.pushState({ nvB: 1 }, '', location.href); } catch (e) { }
  function setUI(on) { if (on) { app.classList.add('ui'); pushLayer('ui'); } else dropLayer('ui'); }
  function showSheet() { pn.classList.remove('full'); pn.style.transform = ''; app.classList.add('sheet'); pushLayer('sheet'); }

  // 대사 형광펜 색: 테마 강조색의 색상으로, 밝은 테마는 연하고 선명하게, 어두운 테마는 은은하게.
  // 형광펜 위 글자가 바탕 위 글자만큼(80% 이상) 또렷하도록 진하기를 테마마다 계산
  function hx(h) { h = h.replace('#', ''); return [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16) / 255; }); }
  function lumi(c) { return c.map(function (v) { return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }).reduce(function (s, v, i) { return s + v * [0.2126, 0.7152, 0.0722][i]; }, 0); }
  function ctr(a, b) { var x = lumi(a), y = lumi(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  function toHsl(c) {
    var r = c[0], g = c[1], b = c[2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, h = 0, s = 0, d = mx - mn;
    if (d) { s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; }
    return [h, s, l];
  }
  function fromHsl(h, s, l) {
    function f(n) { var k = (n + h * 12) % 12, a = s * Math.min(l, 1 - l); return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }
    return [f(0), f(8), f(4)];
  }
  // 형광펜: 테마 강조색 계열의 밝은 색을 '형광펜 진하기'만큼 비치게 깔고, 그 위 글자는 또렷한 쪽(테마 글자색 또는 어두운 색)으로
  function rgbs(c, a) { return 'rgba(' + c.map(function (v) { return Math.round(v * 255); }).join(',') + ',' + (a == null ? 1 : a) + ')'; }
  // hh: 바탕과 강조색이 같은 계열이라 형광펜이 묻히는 테마(연두, 종이, 세피아)는 형광펜 색상을 따로 정함
  function hlSet(t, pct) {
    var a = Math.max(0.1, Math.min(1, (pct == null ? 50 : pct) / 100)), hue = t.hh != null ? t.hh / 360 : toHsl(hx(t.ac))[0], bg = hx(t.bg), fg = hx(t.fg);
    var green = hue > 0.17 && hue < 0.47 ? 0.65 : 1; // 초록 계열은 눈에 더 세게 보여서 채도를 낮춤
    var hl = t.dark ? fromHsl(hue, 0.42 * green, 0.62) : fromHsl(hue, 0.62 * green, 0.8), hl2 = t.dark ? fromHsl(hue, 0.2, 0.6) : fromHsl(hue, 0.3, 0.84);
    function blend(c) { return c.map(function (v, i) { return v * a + bg[i] * (1 - a); }); }
    var b1 = blend(hl), b2 = blend(hl2), dark0 = t.dark ? bg : fg;
    var ink = Math.min(ctr(fg, b1), ctr(fg, b2)) >= Math.min(ctr(dark0, b1), ctr(dark0, b2)) ? fg : dark0;
    var up = lumi(ink) > lumi(b1);
    for (var k = 0; k < 10 && (ctr(ink, b1) < 7 || ctr(ink, b2) < 7); k++) ink = ink.map(function (v) { return up ? v + (1 - v) * 0.2 : v * 0.8; });
    return { '--hl': rgbs(hl, a), '--hl2': rgbs(hl2, a), '--hlfg': rgbs(ink) };
  }
  function applyPrefs() {
    var t = THEMES[themeKey()];
    var F = (prefs.font === 'custom' && customFont()) || FONTS[prefs.font] || FONTS.pretendard; loadFont(prefs.font); loadFont('pretendard');
    var v = { '--bg': t.bg, '--fg': t.fg, '--mut': t.mut, '--card': t.card, '--bd': t.bd, '--ac': t.ac, '--font': F.f,
      '--ui': FONTS.pretendard.f, '--fs': prefs.fs + 'px', '--lh': prefs.lh, '--ps': prefs.ps + 'em', '--mw': prefs.mw + 'px',
      '--pad': prefs.pad + 'px', '--ind': prefs.ind ? '1em' : '0', '--ta': prefs.just ? 'justify' : 'left', '--wb': prefs.just ? 'normal' : 'keep-all' }; // 양쪽 정렬은 글자 단위 줄바꿈이라야 띄어쓰기가 벌어지지 않음
    var hs = hlSet(t, prefs.hla); Object.keys(hs).forEach(function (k) { v[k] = hs[k]; });
    Object.keys(v).forEach(function (k) { app.style.setProperty(k, v[k]); });
    app.classList.toggle('dlg1', +prefs.dlg === 1); app.classList.toggle('dlg2', +prefs.dlg === 2);
    app.classList.toggle('dk', !!t.dark); // 어두운 테마: 글자를 살짝 가늘게 (밝은 글씨가 번져 보이는 것 줄임)
    document.documentElement.style.background = t.bg;
    var mc = document.querySelector('meta[name=theme-color]');
    if (!mc) { mc = document.createElement('meta'); mc.name = 'theme-color'; document.head.appendChild(mc); }
    mc.content = t.bg;
    if (pn.dataset.mode === 'set') syncPanel();
  }

