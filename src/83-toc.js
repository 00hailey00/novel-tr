  // ===================== 목차 =====================
  var tocMem = {}, tocNoSub = [], tocLoad = {}, tocProg = {}, tocGen = 0, cfWait = false;
  // 목차 불러오기는 작품마다 한 번만: 작품을 열 때 미리 시작해 두고, 목차를 열면 이미 하던 걸 이어서 기다림 (처음부터 다시 받지 않게)
  function tocGet(tu, chUrl) {
    if (tocMem[tu] && tocMem[tu].length) return Promise.resolve(tocMem[tu]);
    if (tocLoad[tu]) return tocLoad[tu];
    var g = tocGen;
    var p = tocLoad[tu] = loadToc(tu, chUrl, function (pn, cn) { if (g === tocGen) tocProg[tu] = [pn, cn]; }).then(function (list) {
      if (g !== tocGen) return list; // 그사이 목차 새로고침 등으로 비웠으면 결과를 기억하지 않음
      delete tocLoad[tu]; delete tocProg[tu];
      if (list && list.length) { tocMem[tu] = list; try { chapters.forEach(fixNav); updateTail(); } catch (e) { } }
      return list;
    }, function (e) { if (g === tocGen) { delete tocLoad[tu]; delete tocProg[tu]; } throw e; }); // 실패는 기억하지 않음 (목차를 열면 다시 시도)
    return p;
  }
  function tocReset() { tocGen++; tocMem = {}; tocLoad = {}; tocProg = {}; }
  // 예전에 번호만으로 저장된 화 제목: 원본 페이지를 다시 읽어 소제목을 찾고, 찾은 것만 한 번에 번역해 채움
  async function findSubtitles() {
    var list = tocNoSub.slice(0, 80), found = [], done = 0;
    if (!list.length) return;
    toast('원본 페이지에서 소제목을 찾는 중 (0/' + list.length + ')');
    async function one(u) {
      try {
        var d = await getDoc(u), t = titleOf(d), bd = findBody(d);
        var t0 = t; if (bd) t = liftFor(u, t, lines(bd)).t;
        var sub = stripNum(t);
        if (sub && (hanOnly(sub) > 0 || latLen(sub) > 2)) found.push({ u: u, t: t.replace(/\s+/g, ' ').trim(), body: t !== t0 });
      } catch (e) { }
      done++; if (done % 5 === 0) toast('원본 페이지에서 소제목을 찾는 중 (' + done + '/' + list.length + ')');
    }
    for (var i = 0; i < list.length; i += 4) await Promise.all(list.slice(i, i + 4).map(one));
    // 여러 화에 똑같이 붙은 글은 소제목이 아니라 사이트 문구(작품명·메뉴 등)라 버림
    var cnt = {}; found.forEach(function (f) { var k = stripNum(f.t); cnt[k] = (cnt[k] || 0) + 1; });
    found = found.filter(function (f) { return cnt[stripNum(f.t)] === 1 || found.length === 1; });
    if (!found.length) { toast('원본 페이지에도 소제목이 없어요 (' + list.length + '개 확인)'); return; }
    toast('소제목 ' + found.length + '개를 번역하는 중');
    try {
      var it = chapters[curIndex()] || lastItem();
      var sys = '너는 중국어 웹소설 제목 번역가다. 각 줄은 한 화의 제목이다. 줄마다 한국어로 번역해 같은 줄 수로만 출력한다. 번호는 숫자 그대로 두고, 사람 이름은 한국 한자음으로 쓴다. 설명은 붙이지 않는다.' +
        (it && namesText(it.ch.id) ? '\n\n인물 이름 표기:\n' + namesText(it.ch.id) : '');
      var out = (await callApi(found.map(function (f) { return f.t; }).join('\n'), 0.2, sys, null, null, null, { n: 3 })).split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean);
      if (out.some(badTitle) || out.length !== found.length) throw new Error('모델이 제목 번역을 거절했어요'); // 거절 문구가 제목 자리에 들어가지 않게 통째로 버림
      var n = 0;
      found.forEach(function (f, k) {
        var ko = out[k]; if (!ko || hanOnly(ko) > ko.length / 2 || latLen(ko) > ko.length / 2) return;
        var v = cacheGet(f.u); if (!v) return; v.title = ko;
        // 본문 첫 줄에서 찾은 소제목이면 번역본 첫 줄(같은 소제목)은 본문에서 뺌
        if (f.body && v.lines && v.lines.length > 3 && v.lines[0].length <= 60 && !/^[“「『"']/.test(v.lines[0])) { v.lines = v.lines.slice(1); if (v.parts && v.parts[0]) v.parts[0]--; }
        cachePut(f.u, v, (cIndex()[ckey(f.u)] || {}).w); n++;
        chapters.forEach(function (c) { if (ckey(c.ch.url) === ckey(f.u)) { if (c.v) c.v.title = ko; setTitle(c, ko); } });
      });
      toast('소제목 ' + n + '개를 채웠어요');
      renderToc();
    } catch (e) { toast('소제목을 번역하지 못했어요: ' + String(e.message).slice(0, 40)); }
  }
  // 목차 링크 글자에 붙은 사이트 표시(免费·最新·VIP 같은 딱지, 앞의 순번)를 걷어냄: '09 最新 第8章' → '第8章', '第2章 免费' → '第2章'
  var TOCTAG = /(^|\s)(免费|免費|最新|最新章[节節]|VIP|vip|收费|收費|付费|付費|new|NEW|hot|HOT|热|熱|荐|薦|推荐|推薦|更新|試讀|试读|限免)(?=\s|$)/g;
  function tocText(raw) {
    var t0 = String(raw || '').replace(/\s+/g, ' ').trim(), t = t0;
    for (var i = 0; i < 3; i++) t = t.replace(TOCTAG, ' ').replace(/\s+/g, ' ').trim();
    t = t.replace(/(免费|免費|收费|收費|付费|付費|VIP)$/, '').trim();
    t = t.replace(/^(章[節节]列表|目[錄录])[\s:：︰]+(?=第)/, ''); // '章節列表 第179章 …'
    t = t.replace(/^\d{1,4}[.、]?\s+(?=第\s*[\d零〇一二三四五六七八九十百千两]+\s*[章回节節话話])/, ''); // 순번 + 第N章
    return t || t0;
  }
  function parseToc(doc, tocUrl, chUrl, raw) {
    var dir = workId(String(chUrl || '').replace(/[?#].*$/, '').replace(/\/$/, '')), seen = {}, out = [];
    var CHRX = /第\s*[\d一二三四五六七八九十百千零〇两]+\s*[章回节節话話]|^\s*\d+[\.、\s]|^\s*((vol(ume)?|book)\.?\s*\d+\s*[-:,]?\s*)?(chapter|chap|ch|episode|ep|part)\.?\s*\d+/i;
    var as = [].slice.call(doc.querySelectorAll('a[href]'));
    // 화 고르기 선택 상자(워드프레스 소설 사이트 등)도 링크처럼 봄
    [].forEach.call(doc.querySelectorAll('select option'), function (o) {
      var v = o.getAttribute('data-redirect') || o.getAttribute('value') || '';
      if (/^(https?:)?\/\/|^\//.test(v)) as.push({ getAttribute: function () { return v; }, textContent: o.textContent });
    });
    function take(test) {
      out = []; seen = {};
      as.forEach(function (a) {
        var u; try { u = new URL(a.getAttribute('href'), tocUrl).href.replace(/#.*$/, ''); } catch (e) { return; }
        var t = tocText(a.textContent);
        if (!t || u === tocUrl || isPageLink(u, t, tocUrl) || !test(u, t)) return;
        if (seen[u]) { // 같은 화가 또 나옴: 앞의 것이 목록과 동떨어진 하나짜리(작품 소개의 '최신 화' 링크 등)면 뒤의 목록 쪽 자리로 옮김
          var j = out.map(function (o) { return o.u; }).indexOf(u), o = out[j], nx = out[j + 1], n0 = chNum(o.t), n1 = nx ? chNum(nx.t) : null;
          if (j >= 0 && nx && n0 != null && n1 != null && Math.abs(n1 - n0) > 2) { out.splice(j, 1); out.push({ u: u, t: t }); }
          return;
        }
        seen[u] = 1; out.push({ u: u, t: t });
      });
    }
    var CHU = /\.(s?html?|php)$|\/\d+([-_.]\d{1,2})?\/?$|\/(chapter|chap|ch|episode|ep)[-_]?\d+[^\/]*\/?$/i;
    take(function (u) { return u.indexOf(dir) === 0 && CHU.test(u); });
    var dir2 = workId(String(tocUrl || '').replace(/[?#].*$/, '')); // 지금 화가 목차와 다른 폴더에 있을 때(최신 화 상자의 주소 등): 목차 페이지 폴더로
    if (out.length < 5 && dir2 && dir2 !== dir && dir2.length > 9) take(function (u) { return u.indexOf(dir2) === 0 && CHU.test(u); });
    if (out.length < 5) take(function (u, t) { return CHRX.test(t); });
    return raw ? out : sortToc(dedupeSame(dropDupBlock(out)));
  }
  // 목차가 여러 쪽으로 나뉜 사이트: 쪽 링크(1 2 3 / 下一頁 / 1-100章 / 선택 상자)를 따라가 전부 모음
  var PAGE_T = /^\s*(\d{1,3}|下一?[頁页]|[尾末][頁页]|最[後后]一?[頁页]|next|›|»|>>?|第\s*\d+\s*[頁页]|\d+\s*[-~～—–]\s*\d+\s*[章回节節话話]?)\s*$/i;
  var FULL_T = /(完整|全部|所有|全本)\s*(目[錄录]|章[節节]|列表)|查看(全部|更多|完整)|更多章[節节]|章[節节]目[錄录]|點擊查看|点击查看/;
  var PAGE_W = /^\s*(下一?[頁页]|[上前首尾末]一?[頁页]|最[後后]一?[頁页]|next|prev|›|»|‹|«|<<?|>>?)\s*$/i;
  function pgShape(u) { return String(u).replace(/#.*$/, '').replace(/[_\-]?\d+/g, '').replace(/\/(index)?(\.\w+)?$/, ''); }
  // 목차의 쪽 넘김 링크인지 (숫자만 있는 링크는 주소 모양이 목차와 같을 때만 — 화 제목이 '011'처럼 숫자뿐인 사이트도 있어서)
  function isPageLink(u, t, tocUrl) {
    if (PAGE_W.test(t)) return true;
    if (!PAGE_T.test(t)) return false;
    return pgShape(u) === pgShape(tocUrl) || /[?&](page|p|pn|pageno|pageindex)=\d+/i.test(u);
  }
  function tocPages(doc, base, chSet) {
    var out = [], h = hostOf(base);
    function add(u) {
      try { u = new URL(u, base).href.replace(/#.*$/, ''); } catch (e) { return; }
      if (hostOf(u) !== h || chSet[u] || out.indexOf(u) >= 0 || u === base) return;
      out.push(u);
    }
    [].forEach.call(doc.querySelectorAll('select option[value]'), function (o) {
      var v = o.getAttribute('value'); if (v && /[\/.?=]/.test(v) && /\d/.test(o.textContent + v)) add(v);
    });
    [].forEach.call(doc.querySelectorAll('a[href]'), function (a) {
      var t = a.textContent.replace(/\s+/g, ' ').trim(), hr = a.getAttribute('href');
      if (!hr || /^\s*(javascript:|#)/i.test(hr)) return;
      var au; try { au = new URL(hr, base).href; } catch (e) { return; }
      if (isPageLink(au, t, base) && !/^\s*([上前首]|prev|‹|«|<)/i.test(t)) add(hr);
    });
    return out;
  }
  // 화 목록을 스크립트로 늦게 그리는 목차 페이지: 숨은 창에서 열어 목록이 더 늘지 않을 때까지 기다림
  function getTocLive(url, chUrl) {
    return new Promise(function (res) {
      var f = document.createElement('iframe'), t0 = Date.now(), last = -1, lastCh = Date.now(), fin = false;
      f.__nvKeep = 1; f.setAttribute('sandbox', 'allow-scripts allow-same-origin');
      f.style.cssText = 'position:fixed;left:-10000px;top:0;width:420px;height:900px;border:0;visibility:hidden';
      function end(d) { if (fin) return; fin = true; clearInterval(iv); setTimeout(function () { f.remove(); }, 50); res(d); }
      var iv = setInterval(function () {
        var d = null; try { d = f.contentDocument; } catch (e) { }
        if (d && d.readyState !== 'loading' && d.location && d.location.href !== 'about:blank') {
          var n = 0; try { n = parseToc(d, url, chUrl, true).length; } catch (e) { }
          if (n !== last) { last = n; lastCh = Date.now(); }
          // 사이트가 막아서 짧은 오류 화면만 뜬 채 그대로면 오래 기다리지 않음 (인증 화면은 몇 초 뒤 다른 주소로 넘어가니 주소가 그대로일 때만)
          var bt = 0; try { bt = (d.body && d.body.textContent || '').trim().length; } catch (e) { }
          if (!n && bt < 400 && Date.now() - t0 > 6000 && d.location.href === (f._h0 || (f._h0 = d.location.href))) return end(null);
          if ((n >= 3 && Date.now() - lastCh > 1500) || Date.now() - t0 > 12000) { var c = null; try { c = new DOMParser().parseFromString(d.documentElement.outerHTML, 'text/html'); } catch (e) { } return end(c); }
        } else if (Date.now() - t0 > 12000) end(null);
      }, 400);
      f.src = url; document.documentElement.appendChild(f);
    });
  }
  // 워드프레스 소설 테마(Madara 등): 화 목록을 따로 요청해서 받아 옴 (작품주소/ajax/chapters/, 안 되면 admin-ajax)
  async function postDoc(u, body) {
    var same = false, su = sameUrl(u); if (su) { same = true; u = su; }
    var hd = { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8', 'X-Requested-With': 'XMLHttpRequest' }, txt = null;
    if (same) { try { var r0 = await pageXhr('POST', u, body || '', hd, false); if (r0.status >= 200 && r0.status < 300) txt = r0.responseText || ''; } catch (e) { } }
    if (same && txt == null) { try { var r = await fetch(u, { method: 'POST', credentials: 'include', headers: hd, body: body || '' }); if (r.ok) txt = await r.text(); } catch (e) { } }
    if (txt == null) { var r2 = await gxhr({ method: 'POST', url: u, data: body || '', headers: hd, timeout: 30000 }); if (r2.status >= 200 && r2.status < 300) txt = r2.responseText || ''; }
    return txt == null ? null : new DOMParser().parseFromString(txt, 'text/html');
  }
  async function madaraToc(doc, tocUrl) {
    var holder = doc.querySelector('#manga-chapters-holder, [data-id].c-page-content, .page-content-listing');
    if (!holder && !/wp-manga|madara/i.test((doc.body && doc.body.className) || '')) return null;
    var base = tocUrl.split(/[?#]/)[0].replace(/\/?$/, '/'), d = null;
    try { d = await postDoc(base + 'ajax/chapters/', ''); } catch (e) { }
    if (d && d.querySelectorAll('a[href]').length >= 2) return d;
    var id = (doc.querySelector('#manga-chapters-holder') || {}).getAttribute && doc.querySelector('#manga-chapters-holder').getAttribute('data-id');
    if (id) { try { d = await postDoc(new URL('/wp-admin/admin-ajax.php', tocUrl).href, 'action=manga_get_chapters&manga=' + encodeURIComponent(id)); } catch (e) { } }
    return d && d.querySelectorAll('a[href]').length >= 2 ? d : null;
  }
  async function loadToc(tocUrl, chUrl, onProg) {
    var doc = null, base = tocUrl, err0 = null, live = false;
    try { doc = await getDoc(tocUrl); } catch (e) { err0 = e; } // 403 등으로 막히면: 숨은 창으로 직접 열거나 화 페이지의 '화 고르기'로
    if (!doc) {
      if (chUrl) { try { var cd0 = await getDoc(chUrl); if (parseToc(cd0, chUrl, chUrl, true).length >= 3 && cd0.querySelector('select option')) { doc = cd0; base = tocUrl = chUrl; } } catch (e) { } }
      if (!doc && !(err0 && err0.cf)) { doc = await getTocLive(tocUrl, chUrl); live = true; } // 사람인지 확인 화면은 숨은 창으로 못 넘기니 기다리지 않음
      if (!doc) throw err0 || new Error('목차 페이지를 열지 못했어요');
    }
    // 한 작품을 쪽으로 이어 올린 사이트: 목차가 따로 없어서 '尾页' 번호로 1쪽부터 끝 쪽까지.
    // 페이지 아래의 '추천 소설' 목록이 목차처럼 읽히므로 목차 읽기보다 먼저 봄 (지금 화도 그 쪽들 중 하나일 때만)
    var sq = seqPages(doc, tocUrl, chUrl);
    if (!sq && chUrl && seqStem(chUrl) && seqStem(chUrl) === seqStem(tocUrl)) { try { sq = seqPages(await getDoc(chUrl), chUrl, chUrl); } catch (e) { } }
    if (sq) return sq;
    if (parseToc(doc, tocUrl, chUrl, true).length < 3) { var md = await madaraToc(doc, tocUrl); if (md) doc = md; }
    if (parseToc(doc, tocUrl, chUrl, true).length < 3 && chUrl) { // 화 페이지의 '화 고르기' 상자에 전체 목록이 있으면 그걸로 (숨은 창보다 빠름)
      try { var cd = await getDoc(chUrl); if (parseToc(cd, chUrl, chUrl, true).length >= 3 && cd.querySelector('select option')) { doc = cd; base = chUrl; tocUrl = chUrl; } } catch (e) { }
    }
    if (parseToc(doc, tocUrl, chUrl, true).length < 3 && !live) { var ld = await getTocLive(tocUrl, chUrl); if (ld) doc = ld; } // 숨은 창은 한 번만
    var fl = [].filter.call(doc.querySelectorAll('a[href]'), function (a) { return FULL_T.test(a.textContent) && a.textContent.length < 20; })[0];
    if (fl) { try { var fu = new URL(fl.getAttribute('href'), tocUrl).href; if (fu.split('#')[0] !== tocUrl.split('#')[0]) { doc = await getDoc(fu); base = fu; } } catch (e) { } }
    var all = [], seen = {}, seenN = {}, keepDir = null; // seenN: www/m./https/끝의 / 차이만 나는 같은 주소
    // keepDir: 첫 쪽의 화들이 거의 다 한 폴더에 있으면 다음 쪽부터도 그 폴더 것만 (옆 칸의 다른 작품 링크가 섞이지 않게)
    function addList(d, u) { parseToc(d, u, chUrl, true).forEach(function (c) { var nk = normU(c.u); if (seen[c.u] || seenN[nk] || (keepDir && c.u.indexOf(keepDir) !== 0)) return; seen[c.u] = 1; seenN[nk] = 1; all.push(c); }); }
    addList(doc, base);
    var wd = workId(chUrl); if (all.filter(function (c) { return c.u.indexOf(wd) === 0; }).length > all.length * 0.6) keepDir = wd;
    var done = {}, queue = tocPages(doc, base, seen), t0 = Date.now(); done[base] = 1;
    while (queue.length && Object.keys(done).length < 80 && Date.now() - t0 < 60000) {
      var batch = queue.splice(0, 4).filter(function (u) { return !done[u]; });
      batch.forEach(function (u) { done[u] = 1; });
      var docs = await Promise.all(batch.map(function (u) { return getDoc(u).then(function (d) { return { d: d, u: u }; }, function () { return null; }); }));
      docs.forEach(function (x) {
        if (!x) return; var n0 = all.length; addList(x.d, x.u);
        if (all.length > n0) tocPages(x.d, x.u, seen).forEach(function (u) { if (!done[u] && queue.indexOf(u) < 0) queue.push(u); });
      });
      if (onProg) onProg(Object.keys(done).length, all.length);
    }
    if (all.length < 3 && chUrl) { try { addList(await getDoc(chUrl), chUrl); } catch (e) { } } // 목차에서 못 찾으면 화 페이지의 '화 고르기' 상자에서
    return sortToc(dedupeSame(dropDupBlock(all)));
  }
  // 'X.html, X_2.html … X_N.html' 처럼 한 작품을 쪽으로 이어 올린 사이트(52书库 등): '尾页'(끝 쪽) 링크로 전체 쪽 목록을 만듦
  var LASTP = /^\s*(尾[页頁]|末[页頁]|最[后後]一?[页頁]|last)\s*$/i;
  // 'X.html'과 'X_7.html'은 둘 다 'X.html' 묶음
  function seqStem(u) { var m = String(u).replace(/#.*$/, '').match(/^(.*\/[^\/_]*?)(?:[_-]\d+)?(\.\w+)$/); return m ? m[1] + m[2] : null; }
  function seqPages(doc, base, chUrl) {
    var a = [].filter.call(doc.querySelectorAll('a[href]'), function (x) { return LASTP.test(x.textContent); })[0];
    if (!a) return null;
    var lu; try { lu = new URL(a.getAttribute('href'), base).href.replace(/#.*$/, ''); } catch (e) { return null; }
    var m = lu.match(/^(.*\/[^\/]*?)([_-])(\d+)(\.\w+)$/); if (!m) return null;
    var n = +m[3], first = m[1] + m[4];
    if (n < 3 || n > 5000) return null;
    function inSeq(u) { var b0 = String(u).replace(/#.*$/, ''); return b0 === first || (b0.indexOf(m[1] + m[2]) === 0 && /^\d+\.\w+$/.test(b0.slice((m[1] + m[2]).length))); }
    if (!inSeq(base)) return null; // 목차로 쓴 주소도, 지금 화도 이 작품의 한 쪽이어야 함 (목차가 여러 쪽인 보통 사이트와 구분)
    if (chUrl && !inSeq(chUrl)) return null;
    var out = [{ u: first, t: '1' }];
    for (var i = 2; i <= n; i++) out.push({ u: m[1] + m[2] + i + m[4], t: String(i) });
    return out;
  }
  // 목차 정렬: 사이트가 '최신 화부터' 보여주거나 '처음부터 읽기' 링크를 섞어 둬도 1화부터 차례대로
  var CN = { '零': 0, '〇': 0, '一': 1, '二': 2, '两': 2, '兩': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9 };
  function cnNum(t) {
    var n = 0, cur = 0;
    for (var i = 0; i < t.length; i++) {
      var c = t[i];
      if (c in CN) cur = CN[c];
      else if (c === '十') { n += (cur || 1) * 10; cur = 0; }
      else if (c === '百') { n += (cur || 1) * 100; cur = 0; }
      else if (c === '千') { n += (cur || 1) * 1000; cur = 0; }
      else if (c === '萬' || c === '万') { n = (n + cur) * 10000; cur = 0; }
    }
    return n + cur;
  }
  function chNum(t) {
    var m = t.match(/第\s*(\d+)\s*[章回节節话話卷集篇]/) || t.match(/\b(?:chapter|chap|ch|episode|ep)\.?\s*(\d+)/i) || t.match(/^\s*(\d+)(?!\d)/) || t.match(/(?:^|\D)(\d{1,5})(?:\D|$)/);
    if (m) return +m[1];
    m = t.match(/第\s*([零〇一二两兩三四五六七八九十百千萬万]+)\s*[章回节節话話卷集篇]/);
    if (m) return cnNum(m[1]);
    if (/[開开]始[閱阅][讀读]|從頭|从头|第一[章回]|序章|楔子/.test(t)) return 0.5; // '처음부터 읽기' 같은 링크 = 1화 앞
    return null;
  }
  // 여러 이야기를 한 목차에 모은 합본(예: '仙君师父3', '国公姐夫3', '皇帝姑父3'…): 끝의 번호는 이야기마다의 번호라
  // 번호로만 줄 세우면 이야기들이 뒤섞임. 번호를 뺀 이름이 같은 것끼리 묶고, 묶음은 사이트에 처음 나온 순서, 묶음 안은 번호 순
  var PAREN = /\s*[（(【\[][^）)】\]]*[）)】\]]\s*/g;
  function tocNumOf(t) { return chNum(String(t || '').replace(PAREN, ' ')); } // '(06-23)', '(650珠珠加更)' 같은 괄호 속 숫자는 번호가 아님
  function tocStem(t) {
    return String(t || '').replace(PAREN, ' ').replace(/第\s*[\d零〇一二两兩三四五六七八九十百千]+\s*[章回节節话話]/g, ' ').replace(/\d+/g, ' ')
      .replace(/[\s\-_—:：.、,，]+$/, '').replace(/\s+/g, ' ').trim();
  }
  function tocGrouped(list) {
    if (!list || list.length < 6) return false;
    var seen = {}, have = 0, dup = 0, stems = {};
    list.forEach(function (c) {
      var n = tocNumOf(c.t); if (n == null) return; have++; if (seen[n]) dup++; seen[n] = 1;
      var st = tocStem(c.t); if (st) stems[st] = (stems[st] || 0) + 1;
    });
    var multi = Object.keys(stems).filter(function (k) { return stems[k] >= 2; }).length;
    return have >= list.length * 0.6 && dup >= have * 0.2 && multi >= 2;
  }
  function tocKey(t) { return String(t || '').replace(PAREN, '').replace(/\s+/g, ''); }
  // 주소로 못 찾은 화를 제목으로 (합본에서 화 번호가 겹칠 때). 화 페이지 제목이 '(快穿)闯入者 仙君师父8'처럼 목차보다 길어도 맞춤
  function tocTitleHit(list, title) {
    var kt = tocKey(title), best = -1, bl = 0;
    if (!kt) return -1;
    list.forEach(function (c, j) {
      var kc = tocKey(c.t); if (!kc || kc.length <= bl) return;
      var p = kt.indexOf(kc); if (p < 0 || /\d/.test(kt.charAt(p + kc.length))) return; // 仙君师父1이 仙君师父12에 걸리지 않게
      best = j; bl = kc.length;
    });
    return best;
  }
  function normU(u) { return String(u).replace(/#.*$/, '').replace(/^https?:\/\/(www\.|m\.)?/i, '//').replace(/\/$/, ''); }
  // '최신 화' 상자: 목차 페이지 맨 위(또는 맨 아래)에 최근 화 몇 개를 다른 주소로 한 번 더 보여 주는 사이트가 있음.
  // 맨 앞(뒤) 쪽에 몰려 있고 거의 다 본 목록에 또 나오는 줄이면 그 상자로 보고 뺌. 제목 괄호 속은 상자마다 다르게 나오기도 해서 빼고 비교
  function dropDupBlock(L) {
    function pass(L, fromEnd) {
      if (!L || L.length < 12) return L;
      var keys = L.map(function (c) { return tocKey(c.t); }), pos = {};
      keys.forEach(function (k, i) { if (k) (pos[k] = pos[k] || []).push(i); });
      function dup(i) { var p = pos[keys[i]]; return !!p && (fromEnd ? p[0] < i : p[p.length - 1] > i); }
      var drop = {}, n = 0, best = 0, i, lim = Math.min(60, Math.floor(L.length / 2));
      for (i = 0; i < lim; i++) { var j = fromEnd ? L.length - 1 - i : i; if (dup(j)) { n++; if (n >= (i + 1) * 0.8) best = i + 1; } }
      if (best < 3) return L;
      for (i = 0; i < best; i++) { var k = fromEnd ? L.length - 1 - i : i; if (dup(k)) drop[k] = 1; }
      return L.filter(function (c, k) { return !drop[k]; });
    }
    var L1 = pass(L, false); // 위쪽 상자를 먼저 (최신 화는 본 목록 끝에도 있어서, 아래쪽부터 보면 본 목록 끝을 상자로 오해함)
    return L1 !== L ? L1 : pass(L, true);
  }
  // 제목이 글자 하나 안 틀리고 같은 화가 또 나오면 한 번만 (사이트가 같은 화를 다른 주소로 두 번 싣는 경우).
  // '第1章'처럼 번호뿐인 제목은 권마다 되풀이될 수 있어서 건드리지 않음. 번역해 둔 쪽 주소를 남김
  function dedupeSame(L) {
    var at = {}, out = [];
    (L || []).forEach(function (c) {
      var k = String(c.t || '').replace(/\s+/g, '').replace(/（/g, '(').replace(/）/g, ')');
      var rich = chNum(c.t) != null && tocStem(c.t).replace(/[^\u3400-\u9fffA-Za-z가-힣]/g, '').length >= 2;
      if (!rich || !(k in at)) { if (rich) at[k] = out.length; out.push(c); return; }
      var o = out[at[k]]; if (!cacheHas(o.u) && cacheHas(c.u)) out[at[k]] = c;
    });
    return out;
  }
  function decNum(t) {
    var m = String(t || '').match(/^\s*(?:chapter|chap|ch\.?|episode|ep\.?|第)?\s*(\d{1,4})\.(\d{1,2})(?!\d)\s*(?:화|話|话|章)?\s*[-–—:：.]?\s*/i);
    return m ? { n: m[1] + '.' + m[2], rest: t.slice(m[0].length).trim() } : null;
  }
  function sortToc(list) {
    if (tocGrouped(list)) {
      var gi = {}, k = 0;
      list.forEach(function (c) { var st = tocStem(c.t) || c.t; if (!(st in gi)) gi[st] = k++; });
      return list.map(function (c, i) { var n = tocNumOf(c.t); return { c: c, g: gi[tocStem(c.t) || c.t], n: n == null ? 0.5 : n, i: i }; })
        .sort(function (a, b) { return a.g - b.g || a.n - b.n || a.i - b.i; }).map(function (x) { return x.c; });
    }
    var nums = list.map(function (c) { return chNum(c.t); }), have = nums.filter(function (x) { return x != null; }).length;
    if (have < list.length * 0.6) return list; // 번호가 별로 없으면 사이트 순서 그대로
    // 사이트 순서가 이미 거의 번호 순이면 그대로 둠. 본편 뒤의 외전(番外1, 内情1…)이나 권마다 1화부터 다시 세는 목록이
    // 번호만 보고 줄 세우면 본편 사이에 섞여 버림. 거의 거꾸로(최신 화부터)면 뒤집고, 뒤죽박죽일 때만 번호로 줄 세움
    var seq = nums.filter(function (x) { return x != null; }), up = 0, down = 0;
    for (var q = 1; q < seq.length; q++) { if (seq[q] > seq[q - 1]) up++; else if (seq[q] < seq[q - 1]) down++; }
    if (up + down && up >= (up + down) * 0.8) return list;
    if (up + down && down >= (up + down) * 0.8) return list.slice().reverse();
    return list.map(function (c, i) { return { c: c, n: nums[i], i: i }; })
      .sort(function (a, b) {
        if (a.n == null && b.n == null) return a.i - b.i;
        if (a.n == null) return 1; if (b.n == null) return -1;
        return a.n - b.n || a.i - b.i;
      }).map(function (x) { return x.c; });
  }
  async function renderToc() {
    var it = chapters[curIndex()] || lastItem(); if (!it) return;
    var w = libAll()[it.ch.id] || {};
    openPage('toc', bookName(w) === '이름 없는 작품' ? '목차' : bookName(w));
    var tocUrl = it.ch.toc || w.toc;
    if (!tocUrl) {
      pgB.innerHTML = '<div class="empty">목차 링크를 찾지 못했어요.</div><button class="btn pri" style="display:flex;margin:0 auto" data-act="pick" data-k="toc">목차 링크 고르기</button>'; return;
    }
    pgB.innerHTML = '<div class="spin">목차 불러오는 중</div>';
    var list = tocMem[tocUrl], tocErr = null;
    if (!list) {
      var piv = setInterval(function () { var pr = tocProg[tocUrl], sp = pgB.querySelector('.spin'); if (pr && sp) sp.textContent = '목차 불러오는 중 (' + pr[0] + '쪽, ' + pr[1] + '화)'; }, 300);
      try { list = (await tocGet(tocUrl, it.ch.url)) || []; }
      catch (e) { tocErr = e; list = []; }
      finally { clearInterval(piv); } // 사이트가 막아도 번역해 둔 화로 목차를 만듦 (아래 '끼워 넣기'). 실패한 목록은 기억하지 않음
    }
    if (pageMode !== 'toc') return;
    var noSite = !list.length; // 사이트 목차를 못 읽으면 읽고 번역해 둔 화로만 목차를 만듦 (아래 '끼워 넣기'가 채움)
    // 목차에 안 보이는 화라도 이 작품으로 번역해 둔 화는 끼워 넣음 (사이트 목차가 일부만 보여 줘도 읽던 곳을 찾을 수 있게)
    var have = {}; list.forEach(function (c) { have[ckey(c.u)] = 1; });
    // '처음부터 읽기' 같은 링크는 1화와 겹치니 뺌
    if (list.length > 3) list = list.filter(function (c) { return !/^(開始|开始|從頭|从头|立即)\s*(閱讀|阅读)$|^(开始阅读|開始閱讀)/.test(c.t.trim()); });
    // 목차에 이미 있는 화(제목 또는 화 번호가 같은 것)는 번역 기록에서 또 끼워 넣지 않음 — 나뉜 화의 2쪽, '009'와 '제9화' 같은 경우
    var trT = {}, nums = {}, grp = tocGrouped(list); // 합본이면 화 번호가 이야기마다 겹쳐서 번호로 맞추는 일(겹침 판단, 읽는 중 표시, 빠진 화 안내, 'N화' 표시)은 하지 않음
    list.forEach(function (c) { var tr0 = cacheHas(c.u), n0 = grp ? null : chNum(c.t); if (n0 != null && n0 >= 1) nums[n0] = 1; if (tr0 && tr0.t) { trT[tr0.t] = 1; var n1 = grp ? null : chNum(tr0.t); if (n1 != null && n1 >= 1) nums[n1] = 1; } });
    // 목록에 없는 번역해 둔 화를 끼울 때, 사이트 목차의 화들과 다른 사이트나 폴더에 있는 화는 빼기 (잘못 합친 다른 작품의 화가 섞이지 않게)
    var dirs = {}; list.forEach(function (c) { try { dirs[workId(c.u)] = 1; } catch (e) { } });
    var I0 = cIndex(), extra = Object.keys(I0).filter(function (k) {
      if (I0[k].w !== it.ch.id || have[k] || trT[I0[k].t]) return false;
      if (list.length >= 3 && !dirs[workId(k)] && ckey(k) !== ckey(it.ch.url)) return false;
      if (idxBad(k)) return false; // 광고·'로딩 중' 같은 잘못 저장된 번역은 목차에 끼워 넣지 않음
      var t2 = String(I0[k].t || '').trim(); if (!t2 || LOADT.test(t2) || LOADT.test(stripNum(t2))) return false; // 제목을 못 읽은 화(대개 나뉜 화의 뒤쪽 쪽)는 어디에 둘지 몰라 빼 둠
      var n2 = chNum(I0[k].t || ''); if (n2 != null && nums[n2]) return false;
      if (list.length >= 3 && (n2 == null || n2 < 1)) return false;
      if (grp && list.length >= 3) return false; // 합본: 번호로 겹침을 가릴 수 없어 목록에 없는 번역은 끼워 넣지 않음 // 목차가 멀쩡한데 화 번호도 없는 번역: 예전에 다음 화를 잘못 따라가 번역된 엉뚱한 페이지일 가능성이 커서 뺌
      return true;
    });
    var curHit = 0, curN = chNum(it.title || ''), curAlias = !grp && !have[ckey(it.ch.url)] && curN != null && nums[curN];
    var curTi = grp && !have[ckey(it.ch.url)] ? tocTitleHit(list, it.ch.title || '') : -1, curRow = curTi >= 0 ? list[curTi] : null; if (curRow) curAlias = true; // 합본: 목록에 없는 주소로 연 화는 제목으로 // 지금 화가 목차에 없는 2쪽이면 같은 번호 줄을 '읽는 중'으로
    if (!have[ckey(it.ch.url)] && !curAlias && extra.indexOf(ckey(it.ch.url)) < 0) extra.push(ckey(it.ch.url));
    if (extra.length) {
      var exs = extra.map(function (k) { return { u: k, t: (I0[k] && I0[k].t) || it.title || k, extra: 1 }; });
      if (!list.length) list = sortToc(exs);
      else { // 사이트 목차 순서는 그대로 두고, 번역해 둔 화를 번호가 더 큰 첫 화 앞에 끼움 (번호가 없으면 맨 끝)
        list = list.slice();
        exs.forEach(function (e) {
          var n = chNum(e.t), at = list.length;
          if (n != null) for (var j = 0; j < list.length; j++) { var m = chNum(list[j].t); if (m != null && m > n) { at = j; break; } }
          list.splice(at, 0, e);
        });
      }
    }
    // 화 번호가 크게 건너뛰는 곳: 사이트 목차가 일부만 보여 주는 경우 알려 줌
    var gap = null, prevN = null;
    // 앞뒤 화와 번호가 동떨어진 하나짜리(사이트가 잘못 붙인 '第一回 …' 같은 줄, 맨 위의 최신 화 링크)는 빼고 봄
    var gn = list.map(function (c) { var n = chNum(c.t); return n != null && n >= 1 ? n : null; });
    gn.forEach(function (n, i) {
      if (n == null) return;
      var a = null, b = null, j; for (j = i - 1; j >= 0 && a == null; j--) a = gn[j]; for (j = i + 1; j < gn.length && b == null; j++) b = gn[j];
      if ((a != null && Math.abs(n - a) > 5) && (b != null && Math.abs(n - b) > 5)) return;
      if (prevN != null && n - prevN > 5 && !gap) gap = [prevN + 1, n - 1]; prevN = n;
    });
    if (noSite || grp) gap = null;
    var read = (libAll()[it.ch.id] || {}).read || {}, cur = it.ch.url.replace(/#.*$/, ''), readN = 0, trN = 0;
    var noSub = [];
    // 여러 화에 똑같은 소제목이 붙어 있으면(예전 버전이 사이트 문구를 소제목으로 잘못 넣은 경우) 지우고 번호만 남김
    var subCnt = {};
    list.forEach(function (c) { var tr0 = cacheHas(c.u), st = tr0 ? stripNum(tr0.t) : ''; if (st) subCnt[st] = (subCnt[st] || 0) + 1; });
    // 사이트 목차는 번호뿐인데 번역본엔 서로 다른 소제목이 여럿 → 본문 첫 줄에 소제목을 적는 사이트
    var liftN = 0; list.forEach(function (c) { var tr0 = cacheHas(c.u), st = tr0 ? stripNum(tr0.t) : ''; if (st && subCnt[st] < 3 && !stripNum(c.t)) liftN++; });
    if (liftN >= 2) subHost(it.ch.url, 1);
    list.forEach(function (c) {
      var tr0 = cacheHas(c.u), st = tr0 ? stripNum(tr0.t) : '';
      if (st && (subCnt[st] >= 3 || badTitle(tr0.t))) { var v0 = cacheGet(c.u); if (v0) { var nn = chNum(c.t); v0.title = nn != null && nn >= 1 ? '제' + (nn | 0) + '화' : c.t; cachePut(c.u, v0, (cIndex()[ckey(c.u)] || {}).w); st = ''; } }
      if (tr0 && !st && !stripNum(c.t)) liftCached(c.u);
    });
    var TT = gget('tt:' + it.ch.id, {}) || {}, ttMiss = {}, labSeen = {}; // labSeen: 'N화' 표시는 그 번호가 처음 나올 때만 (본편 뒤 외전 1, 2…는 번호 없이 제목만)
    var rows = list.map(function (c, i) {
      var tr = cacheHas(c.u); if (tr && idxBad(ckey(c.u))) tr = null;
      var isRead = read[ckey(c.u)] || read[c.u], isCur = ckey(c.u) === ckey(cur) || c === curRow || (curAlias && !curRow && !curHit && (chNum(c.t) === curN || chNum((cacheHas(c.u) || {}).t || '') === curN) && (curHit = 1));
      if (isRead) readN++; if (tr) trN++;
      // 사이트마다(같은 작품 안에서도) '027', '제027화', '第27章 …'처럼 제목 모양이 제각각이라: 번호 칸 + 소제목으로 통일
      var num = grp ? null : chNum(c.t); if (!grp && (num == null || num < 1)) num = tr ? chNum(tr.t) : null;
      var dO = decNum(c.t), dT = tr ? decNum(tr.t) : null; // 18.1, 18.2처럼 나눠 올린 화: 번호 칸에 '18.1화', 소제목에서 '.1'이 남지 않게
      var subO = dO ? dO.rest : stripNum(c.t), subT = tr ? (dT ? dT.rest : stripNum(tr.t)) : '';
      if (LOADT.test(subO)) subO = ''; if (LOADT.test(subT)) subT = '';
      if (!subT && subO && TT[subO] && !badTitle(TT[subO])) subT = TT[subO]; else if (!subT && subO && needTT(subO)) ttMiss[subO] = 1; // 아직 번역 안 한 화도 목차 제목은 미리 번역해 둔 것으로
      if (subT && subCnt[subT] >= 3) subT = ''; // 저장이 다른 창에 덮여도 화면에는 안 보이게
      subT = applyRep(subT);
      var small = subT && subO && subO !== subT ? subO : '';
      if (tr && !subT && !subO) noSub.push(c.u);
      var lab = (dO || dT) ? (dO || dT).n + '화' : num != null && num >= 1 && num % 1 === 0 && !labSeen[num] ? num + '화' : ''; if (lab && !(dO || dT)) labSeen[num] = 1;
      return '<button class="row' + (isRead ? ' read' : '') + (isCur ? ' cur' : '') + (tr ? ' tr' : '') + '" data-act="open" data-u="' + esc(c.u) + '"><span class="rt">' +
        (c.extra && tr && !isCur ? '<span class="xdel" data-act="extraDel" data-u="' + esc(c.u) + '" aria-label="이 번역 지우기">' + I.x + '</span>' : '') +
        (lab ? '<i class="rn">' + lab + '</i>' : '') + esc(subT || subO || (lab ? '' : LOADT.test(c.t) ? '제목 없는 화' : c.t)) + (small ? '<small>' + esc(small) + '</small>' : '') + '</span>' +
        (isCur ? '<span class="bdg">읽는 중</span>' : tr ? '<span class="bdg">번역됨</span>' : '') + '</button>';
    });
    if (noSite && !list.length) { pgB.innerHTML = '<div class="empty">' + (tocErr && tocErr.cf ? '사이트가 사람인지 확인을 요구해서 목차를 못 가져왔어요.<br>사이트에서 확인을 통과하고 돌아오면 다시 불러와요.</div><button class="btn pri" style="display:flex;margin:0 auto 10px" data-act="cfPass" data-u="' + esc(tocUrl) + '">사이트에서 확인하기</button><div style="display:none">' : tocErr ? '목차를 불러오지 못했어요.<br>' + esc(tocErr.message) : '목차에서 화 목록을 찾지 못했어요.') + '</div><button class="btn pri" style="display:flex;margin:0 auto" data-act="pick" data-k="toc">다른 목차 링크 고르기</button>'; return; }
    pgB.innerHTML = '<div class="tochd"><div class="tst"><b>' + list.length + '화</b><span>읽음 ' + readN + '</span><span>번역 ' + trN + '</span><button class="trf ml" data-act="search">' + I.search + '검색</button><button class="trf" data-act="tocRefresh">' + I.redo + '새로고침</button></div>' +
      '<div class="seg tj"><button data-act="tocTop" aria-label="처음으로">' + I.up + '</button><button data-act="tocCur">읽던 곳</button><button data-act="tocLastTr">번역 끝</button><button data-act="tocEnd" aria-label="최신 화로">' + I.down + '</button></div></div>' +
      (noSite ? '<p class="tgap">' + (tocErr && tocErr.cf ? '사이트가 사람인지 확인을 요구해서 목차를 못 가져왔어요. 번역해 둔 화만 보여요. <button class="tsub" style="display:inline;width:auto;border:0;padding:0" data-act="cfPass" data-u="' + esc(tocUrl) + '">사이트에서 확인하기</button> 확인을 통과하고 이 화면으로 돌아오면 목차를 다시 불러와요. ' : tocErr ? '사이트가 목차를 열어 주지 않아서(' + esc(String(tocErr.message).replace(/^페이지 불러오기 실패\s*/, '오류 ')) + ') 번역해 둔 화만 보여요. 잠시 뒤 새로고침해 보세요. ' : '사이트 목차를 읽지 못해서 번역해 둔 화만 보여요. ') + '<button class="tsub" style="display:inline;width:auto;border:0;padding:0" data-act="pick" data-k="toc">목차 링크 고르기</button></p>' : '') +
      (gap ? '<p class="tgap">' + gap[0] + (gap[1] > gap[0] ? '~' + gap[1] : '') + '화는 사이트 목차에 없어요</p>' : '') +
      (noSub.length > 2 ? '<button class="tsub" data-act="subFind">원본에서 소제목 찾기 (' + noSub.length + '화)</button>' : '') + rows.join('');
    tocNoSub = noSub; idxFlush();
    var c = pgB.querySelector('.row.cur'); if (c) pgB.scrollTop = c.offsetTop - pgB.clientHeight / 2;
    var miss = Object.keys(ttMiss).filter(function (t) { return !(ttTried[it.ch.id] || {})[t]; });
    if (miss.length && orReady(cfg())) ttTranslate(it.ch.id, miss);
  }
  // 목차 제목만 미리 번역 (화 본문은 번역하지 않음). 작품마다 'tt:작품키'에 원문 제목 → 번역 제목으로 저장
  var ttTried = {}, ttBusy = {};
  function needTT(t) { return hanOnly(t) > 0 || latLen(t) > 2; }
  async function ttTranslate(wid, titles) {
    if (ttBusy[wid]) return; ttBusy[wid] = 1;
    var tried = ttTried[wid] = ttTried[wid] || {}; titles.forEach(function (t) { tried[t] = 1; });
    var en = langOf(titles.join(' ')) === 'en', got = 0;
    var sys = (en ? '너는 영어 웹소설 제목 번역가다. 각 줄은 한 화의 소제목이다. 줄마다 자연스러운 한국어로 번역하고, 사람 이름은 외래어 표기법에 맞춰 한글로 쓴다.'
      : '너는 중국어 웹소설 제목 번역가다. 각 줄은 한 화의 소제목이다. 줄마다 자연스러운 한국어로 번역하고, 사람 이름은 한국 한자음으로 읽는다.') +
      ' 입력과 같은 줄 수로, 번역한 제목만 한 줄에 하나씩 출력한다. 번호·원문·설명을 붙이지 않는다.' + (namesText(wid) ? '\n\n인물 이름 표기:\n' + namesText(wid) : '');
    var bud = { n: Math.ceil(titles.length / 60) * 3 + 4 }; // 반으로 나눠 다시 하는 것도 상한
    async function batch(arr) { // 막히거나 줄 수가 안 맞으면 반으로 나눠 다시
      var out = null;
      if (bud.n <= 0) return;
      try { out = scrubAll((await callApi(arr.join('\n'), 0.2, sys, null, null, null, bud)).split(/\n+/)).map(function (x) { return x.replace(/^\s*(\d+[.)]\s*|[-•]\s*)/, '').trim(); }); } catch (e) { out = null; }
      if (out && out.length === arr.length && !out.some(function (x) { return !x || badTitle(x) || hanOnly(x) > x.length / 2; })) {
        var T = gget('tt:' + wid, {}) || {}; arr.forEach(function (t, k) { T[t] = out[k]; }); gset('tt:' + wid, T); got += arr.length; return;
      }
      if (arr.length > 1) { var h = Math.ceil(arr.length / 2); await batch(arr.slice(0, h)); await batch(arr.slice(h)); }
    }
    try {
      toast('목차 제목을 번역하는 중 (' + titles.length + '개)');
      for (var i = 0; i < titles.length; i += 60) await batch(titles.slice(i, i + 60));
    } finally { ttBusy[wid] = 0; }
    if (got && pageMode === 'toc') { var st = pgB.scrollTop; await renderToc(); pgB.scrollTop = st; }
  }

