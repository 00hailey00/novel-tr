  // ===================== 서재 =====================
  function libAll() {
    var L = gget('lib', {}) || {};
    if (!L.__v2) { // 예전 서재: 주소 폴더로만 구분해서 다른 작품이 한데 섞였음 → 작품 이름 기준으로 다시 정리
      var N = { __v2: 1 };
      Object.keys(L).forEach(function (k) {
        var w = L[k]; if (!w || !w.last) return;
        if (!w.book || SITENAME.test(w.book)) { gset('libRestore', 1); return; } // 사이트 이름으로 잘못 묶인 항목은 버리고, 번역 기록에서 다시 만듦
        var id = workKey(w.last.url, w.book, w.toc); w.id = id;
        if (!N[id] || N[id].ts < w.ts) N[id] = w;
      });
      gset('lib', N); L = N;
    }
    return L;
  }
  // 표지: 작품마다 도형 하나 + 차분한 네 가지 색 (배경은 모두 같은 계열, 도형 색만 살짝 비침)
  var COV_C = ['#8fc1da', '#9fc39a', '#b9acd9', '#e3c87f']; // 하늘 · 연두 · 연보라 · 연노랑
  var COV_S = [
    'M22 82V48a28 28 0 0 1 56 0v34H62V48a12 12 0 0 0-24 0v34z', // 아치
    'M50 8C53 38 62 47 92 50C62 53 53 62 50 92C47 62 38 53 8 50C38 47 47 38 50 8z', // 가는 반짝이
    'M50 10Q56 44 90 50Q56 56 50 90Q44 56 10 50Q44 44 50 10z', // 별
    'M50 16L88 82H12z', // 세모
    'M50 10C50 10 22 44 22 62a28 28 0 0 0 56 0C78 44 50 10 50 10z', // 물방울
    'M50 84C14 60 10 40 18 28c9-13 26-12 32 2c6-14 23-15 32-2c8 12 4 32-32 56z', // 하트
    'M50.0 12.0L58.2 34.9L81.3 27.1L68.5 47.8L89.0 60.9L64.9 63.8L67.4 88.0L50.0 71.0L32.6 88.0L35.1 63.8L11.0 60.9L31.5 47.8L18.7 27.1L41.8 34.9Z', // 일곱 갈래 별
    'M14 50a36 16 0 1 0 72 0a36 16 0 1 0-72 0z', // 납작한 타원
    'M24 50a26 34 0 1 0 52 0a26 34 0 1 0-52 0z' // 달걀
  ];
  function coverHash(s) { var h = 2166136261; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } h ^= h >>> 15; h = Math.imul(h, 2246822507) >>> 0; h ^= h >>> 13; return h >>> 0; }
  // 작품마다 차례 번호를 한 번 정해 저장: 이웃한 작품끼리 도형·색이 겹치지 않게 (도형 9가지, 색 4가지를 번갈아)
  function coverNo(id) {
    var L = libAll(), w = L[id];
    if (!w) return coverHash(id);
    if (typeof w.cov === 'number') return w.cov;
    var n = gget('covN', 0) || 0;
    if (!n) { // 처음: 이미 있는 작품들에 오래된 순서대로 번호를 매김
      Object.keys(L).filter(function (k) { return k !== '__v2' && L[k] && typeof L[k].cov !== 'number'; })
        .sort(function (a, b) { return (L[a].ts || 0) - (L[b].ts || 0); }).forEach(function (k) { L[k].cov = n++; });
    } else w.cov = n++;
    gset('lib', L); gset('covN', n);
    return L[id].cov;
  }
  function coverHtml(id, style) {
    var n = coverNo(id), c = COV_C[(n + Math.floor(n / 9)) % COV_C.length], d = COV_S[(n * 4) % COV_S.length];
    return '<div class="cover" style="background:color-mix(in srgb, ' + c + ' 13%, var(--card))' + (style ? ';' + style : '') + '"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="' + d + '" fill="' + c + '" stroke="' + c + '" stroke-width="4" stroke-linejoin="round"/></svg></div>';
  }
  function bookName(w) { return w.bookKo || w.book || '이름 없는 작품'; }
  var libTitleBusy = {};
  function libTouch(it) {
    var ch = it.ch, L = libAll(), w = L[ch.id] || { id: ch.id, read: {} };
    if (w.book && SITENAME.test(w.book) && ch.book && ch.book !== w.book && !SITENAME.test(ch.book)) delete w.bookKo; // 예전에 사이트 이름('52书库')을 작품 이름으로 잘못 잡았으면 번역해 둔 이름도 다시
    if (ch.book && !SITENAME.test(ch.book)) w.book = ch.book; else w.book = w.book || ''; w.toc = ch.toc || w.toc; w.ts = Date.now();
    w.last = { url: ch.url, title: it.title }; w.read = w.read || {}; w.read[ckey(ch.url)] = 1;
    L[ch.id] = w; gset('lib', L);
    topB.textContent = bookName(w); topS.textContent = it.title;
    if (!w.bookKo && w.book && !libTitleBusy[ch.id] && orReady(cfg())) { // 작품 제목을 한 번만 번역해 둠 (짧은 지시문으로)
      libTitleBusy[ch.id] = 1;
      callApi(w.book, 0.2, titleSys(cfg(), ch.id, w.book), null, null, null, { n: 2 }).then(function (o) {
        var t = splitTitle(o.split(/\n+/), '').title || o.split(/\n+/)[0];
        var L2 = libAll(); if (L2[ch.id]) { L2[ch.id].bookKo = t.trim(); gset('lib', L2); topB.textContent = t.trim(); }
      }).catch(function () { });
    }
  }
  function relTime(ts) {
    var d = (Date.now() - ts) / 1000;
    if (d < 60) return '방금'; if (d < 3600) return Math.floor(d / 60) + '분 전'; if (d < 86400) return Math.floor(d / 3600) + '시간 전';
    if (d < 86400 * 30) return Math.floor(d / 86400) + '일 전'; return new Date(ts).toLocaleDateString();
  }
  // 번역 기록(저장된 화 목록)에서 화마다 원본 페이지를 다시 읽어 작품별로 서재를 다시 만듦
  var restoring = false;
  async function restoreLib(manual) {
    if (restoring) return; restoring = true;
    var IX = cIndex(), urls = Object.keys(IX).sort(function (a, b) { return IX[b].ts - IX[a].ts; }).slice(0, 120), done = 0, added = 0;
    if (manual) toast('번역 기록에서 서재를 다시 만드는 중');
    var q = urls.slice();
    async function worker() {
      while (q.length) {
        var u = q.shift();
        try {
          var ch = chapterFull(await getDoc(u), u), L = libAll(), w = L[ch.id];
          if (!w) { w = L[ch.id] = { id: ch.id, read: {}, ts: 0 }; added++; }
          if (ch.book && !SITENAME.test(ch.book)) w.book = w.book || ch.book;
          w.toc = w.toc || ch.toc; w.read = w.read || {}; w.read[ckey(u)] = 1;
          if (!w.last || IX[u].ts > w.ts) { w.last = { url: u, title: IX[u].t || ch.title }; w.ts = IX[u].ts; }
          gset('lib', L);
        } catch (e) { }
        done++;
        if (pageMode === 'lib' && app.classList.contains('page') && done % 10 === 0) renderLibBody();
      }
    }
    await Promise.all([worker(), worker(), worker()]);
    // 작품 이름을 한국어로 (아직 없는 것만)
    var LL = libAll();
    for (var k in LL) {
      var w = LL[k]; if (k === '__v2' || !w || w.bookKo || !w.book || !orReady(cfg())) continue;
      try { var o = await callApi(w.book, 0.2, titleSys(cfg(), k, w.book), null, null, null, { n: 2 }); var L2 = libAll(); if (L2[k]) { L2[k].bookKo = (splitTitle(o.split(/\n+/), '').title || o.split(/\n+/)[0]).trim(); gset('lib', L2); } } catch (e) { }
    }
    gdel('libRestore'); restoring = false;
    if (pageMode === 'lib' && app.classList.contains('page')) renderLibBody();
    if (manual || added) toast('서재를 다시 만들었어요 (작품 ' + (Object.keys(libAll()).length - 1) + '개)');
  }
