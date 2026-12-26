  // ===================== 작품 정보 (서재·목차용) =====================
  function workId(u) { return String(u).replace(/[?#].*$/, '').replace(/[^\/]*$/, ''); }
  // 작품 구분: ① 작품 이름 ② 작품(목차) 페이지 주소 ③ 주소의 폴더 — 사이트마다 주소 구조가 달라서 이름을 먼저 씀
  var SITENAME = /(小[說説说]|[書书]城|[書书]屋|[書书]院|[書书]吧|[書书]库|[書书]庫|[書书]阁|[書书]閣|閱讀|阅读|文學|文学|中文)(網|网|站|城)?$|(網|网|站)$|^(oop|www)\b/i;
  // 합친 작품: 예전 작품 키로 들어오면 합친 쪽 키로 (walias: {예전 키: 새 키})
  function aliasOf(k) { var A = gget('walias', {}) || {}, n = 0; while (A[k] && n++ < 10) k = A[k]; return k; }
  function workKey(url, book, toc) { return aliasOf(workKey0(url, book, toc)); }
  function workKey0(url, book, toc) {
    var host = String(url).replace(/^https?:\/\/(www\.)?/i, '').replace(/\/.*$/, '');
    if (book && !SITENAME.test(book)) return host + '|b:' + book.replace(/\s+/g, '');
    if (toc) return host + '|t:' + ckey(toc).replace(/^https?:\/\/[^\/]+/, '');
    return host + '|d:' + workId(url).replace(/^https?:\/\/[^\/]+/, '');
  }
  var TOCRX = /目[錄录次]|章[節节]列表|返回[書书]?[頁页目]|[書书][頁页]|全部章[節节]|목차|목록|^\s*(table\s+of\s+contents|contents|index|toc|chapters?(\s+list)?|all\s+chapters|novel\s+(info|home|page)|back\s+to\s+(novel|book|index))\s*$/i;
  function bookOf(doc, chTitle, pageUrl) {
    var m = doc.querySelector('meta[property="og:novel:book_name"],meta[name="og:novel:book_name"]');
    if (m && m.content) return m.content.trim();
    var b = doc.querySelector('.bookname a,.book-name,.bookName,#bookname,.crumbs a:nth-last-of-type(1)');
    if (b && b.textContent.trim().length > 1 && b.textContent.trim().length < 40) return b.textContent.trim();
    var bk = ((doc.title || '') + ' ' + chTitle).match(/《([^》]{1,40})》/);
    if (bk) return bk[1].trim();
    // '书名_作者【完结+番外】(2)'처럼 한 작품을 쪽 번호로 이어 올리는 사이트(52书库 등): 밑줄 앞이 작품 이름
    var sk = String(chTitle || '').match(/^\s*([^_【]{1,40}?)_([^_【(（]{1,16})【[^】]*】\s*(?:[(（]\d+[)）])?\s*$/);
    if (sk) return sk[1].trim();
    // 빵부스러기 경로에서 화 주소 바로 윗단계(작품 페이지)로 가는 링크의 글자 (워드프레스 소설 사이트 등)
    try {
      var url0 = pageUrl || (doc.URL && doc.URL !== 'about:blank' ? doc.URL : location.href), up = String(url0).replace(/[?#].*$/, '').replace(/\/$/, '').replace(/[^\/]*$/, '');
      if (up.split('/').length > 4) {
        var sib = up.replace(/\/$/, '') + '.html'; // /books/64656/123.html의 작품 페이지가 /books/64656.html인 사이트(半夏小說 등)
        var bc = [].filter.call(doc.querySelectorAll('.c-breadcrumb a, .breadcrumb a, nav a, a'), function (a) { var h = a.getAttribute('href'); try { var x = new URL(h, url0).href.replace(/[?#].*$/, ''); return x.replace(/\/?$/, '/') === up || x === sib; } catch (e) { return false; } })
          .map(function (a) { return a.textContent.replace(/\s+/g, ' ').trim(); }).filter(function (t) { return t.length > 2 && t.length < 160 && !TOCRX.test(t) && !/^(home|novel|novels|back)$/i.test(t); });
        if (bc.length) return bc.sort(function (a, b) { return b.length - a.length; })[0];
      }
    } catch (e) { }
    var ct = String(chTitle || '').trim(), dt = String(doc.title || '');
    if (ct.length > 1 && dt.indexOf(ct) > 1) { var pre = dt.slice(0, dt.indexOf(ct)).replace(/[\s_\-|–—,，:：]+$/, '').trim(); if (pre.length > 1 && pre.length < 60 && !SITENAME.test(pre) && !/第.{1,8}[章回节節]/.test(pre)) return pre; }
    var parts = (doc.title || '').split(/\s*[_\-|–—,，]\s*/).map(function (x) { return x.trim(); })
      .filter(function (x) { return x.length > 1 && x.length < (latLen(x) > x.length / 2 ? 160 : 40) && x !== chTitle && chTitle.indexOf(x) < 0 && !/第.+[章回节節]|小[說説说]|[書书]城|[書书][库庫]|網|网|在[線线]|閱讀|阅读|中文|oop|\b(chapter|ch\.?\s*\d|episode|novel ?updates|light ?novels?|read ?online)\b/i.test(x); });
    return parts[0] || '';
  }
  function tocOf(doc, url, cands) {
    var L = learned()[hostOf(url) + ':toc'];
    for (var i = 0; i < cands.length; i++) if (L && cands[i].t === L) return cands[i].u;
    for (i = 0; i < cands.length; i++) if (cands[i].t.length <= 20 && TOCRX.test(cands[i].t)) return cands[i].u;
    // 작품 소개·목록 페이지처럼 보이는 링크 (예: /book/123, /info/123, 返回)
    var up = String(url).replace(/[?#].*$/, '').replace(/\/$/, '').replace(/[^\/]*$/, ''), sib = up.replace(/\/$/, '') + '.html';
    function inDir(u) { var x = u.replace(/[?#].*$/, ''); return x.indexOf(up) === 0 && x.length > up.length && x.slice(up.length).indexOf('/') < 0; } // 같은 폴더의 다른 화 (다음 화 링크 등)
    var CHT = /^\s*第.{1,8}[章回节節話话]|^\s*(chapter|ch\.?|episode|ep\.?)\s*\d/i;
    for (i = 0; i < cands.length; i++) if (cands[i].t.length <= 12 && !CHT.test(cands[i].t) && !inDir(cands[i].u) && /\/(book|books|info|novel|catalog|mulu|list|index)[\/_\-]?\d*/i.test(cands[i].u) && /返回|[書书]|目|목|book/i.test(cands[i].t + cands[i].u)) return cands[i].u;
    // 화 주소 바로 위 폴더(예: /novel/작품/chapter-3/ → /novel/작품/)나 같은 이름의 페이지(/books/64656/123.html → /books/64656.html)로 가는 링크 (빵부스러기 경로 등)
    if (up.split('/').length > 4) for (i = 0; i < cands.length; i++) { var cu = cands[i].u.replace(/[?#].*$/, ''); if (cu.replace(/\/?$/, '/') === up || cu === sib) return cands[i].u; }
    return null;
  }
  function chapterFull(doc, url) {
    var ch = chapterOf(doc, url);
    var cands = linkCands(doc, url);
    ch.book = bookOf(doc, ch.title, url);
    var stripped = ch.title.replace(/^\s*《[^》]+》\s*/, '').trim(); if (stripped) ch.title = stripped; // 화 제목 앞의 《작품명》 제거
    ch.toc = tocOf(doc, url, cands); ch.id = workKey(url, ch.book, ch.toc);
    return ch;
  }

