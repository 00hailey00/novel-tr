  // ===================== 화 표시 =====================
  var pending = {}, chapters = [], appending = false;
  function startTranslate(ch, keep, title, limit) {
    if (!pending[ch.url]) pending[ch.url] = { ch: ch, parts: {}, title: null, done: null, subs: [], psubs: [], ctl: { keep: keep, title: title, limit: limit }, t0: Date.now() };
    var P = pending[ch.url];
    P.ctl.onPartial = function (ci, txt) { P.lastProg = Date.now(); P.psubs.forEach(function (f) { f(ci, txt); }); };
    if (!P.done) {
      P.done = translate(ch, function (ci, ls, t) { P.title = t; P.parts[ci] = ls; P.lastProg = Date.now(); P.subs.forEach(function (f) { f(ci, ls, t); }); }, P.ctl);
      P.done.then(function () { P.finished = true; }, function () { P.finished = true; });
    }
    return P;
  }
  // 미리 번역: 0 끔 · 1 앞부분만 · 2 전체
  function preLimit() { if (syncPrefs() && !prefs.pre) stopPre(); return prefs.pre === 2 ? null : prefs.pre === 0 ? 0 : 1; } // 다른 탭에서 바꾼 설정도 바로
  // 미리 번역을 껐을 때: 아직 화면에 없는 화의 번역(미리 번역)을 멈춤. 다음 화로 넘어가면 그때 처음부터 번역
  // 나뉜 화(1페이지, 2페이지…)의 앞쪽 페이지인데 바로 뒤에 다음 페이지가 아닌 다른 화가 있으면(예전 버전이 건너뛴 경우, 다시 번역한 경우) 빠진 페이지를 그 사이에 채움
  function fillPages(item) {
    var i = chapters.indexOf(item), ch = item.ch;
    if (i < 0 || i === chapters.length - 1 || item._filling || !ch.next || !ch.part || !(ch.part[0] < ch.part[1])) return;
    if (ckey(chapters[i + 1].ch.url) === ckey(ch.next)) return;
    item._filling = 1;
    prefetch(ch.next, null, false, true, ch).then(function (nch) {
      item._filling = 0;
      if (!nch || nch.err || chapters.indexOf(item) < 0 || chapters.some(function (c) { return ckey(c.ch.url) === ckey(nch.url); })) return;
      show(nch, null, null, null, item);
    });
  }
  function stopPre() { Object.keys(pending).forEach(cancelPre); }
  function cancelPre(u) {
    var P = u && pending[u]; if (!P || P.finished || chapters.some(function (c) { return c.ch.url === u; })) return;
    P.ctl.cancel = true; delete pending[u];
  }
  // 마지막 화의 다음 화를 지금 설정대로 미리 번역. 미리 번역을 켰을 때, 목차를 읽고 다음 화 주소가 바뀌었을 때
  // (예전엔 주소가 바뀌면 미리 받아 둔 것만 버리고 새로 시작하지 않아서, 이어 읽기가 꺼져 있으면 미리 번역이 안 됐음)
  function kickPre() {
    var L = lastItem(); if (!L || !L.done || L.isLast || !L.ch.next) return;
    var lim = preLimit();
    if (!L.nextP) { L.nextP = prefetch(L.ch.next, lim, true, L.forceNext, L.ch); L.forceNext = false; return; }
    if (lim !== 0) L.nextP.then(function (ch) { if (ch && !ch.err && ch.url && !pending[ch.url]) startTranslate(ch, null, null, lim); });
  }
  // 번역 중에 멈췄을 때: 끝난 부분은 살리고 나머지만 새로 시작
  function restartTranslate(item) {
    var old = pending[item.ch.url], keep = {}, title = null;
    if (old) { old.ctl.cancel = true; keep = old.parts || {}; title = old.title; }
    delete pending[item.ch.url];
    return show(item.ch, item, keep, title);
  }
  // 페이지를 '진짜로' 열어서(숨긴 창) 자바스크립트가 그린 뒤의 모습을 가져옴
  // 원본 HTML에 본문이나 다음 화 버튼이 없는 사이트(스크립트로 그리는 사이트)용
  // minWait: 다 그려진 뒤에도 이만큼은 기다림 (스크립트가 버튼 주소를 늦게 넣는 사이트)
  function getDocLive(url, minWait) {
    return new Promise(function (res, rej) {
      var f = document.createElement('iframe'), t0 = Date.now(), fin = false, lastHl = -1, lastCh = Date.now();
      f.__nvKeep = 1;
      f.setAttribute('sandbox', 'allow-scripts allow-same-origin');
      f.style.cssText = 'position:fixed;left:-10000px;top:0;width:420px;height:900px;border:0;visibility:hidden';
      function snap() {
        try { var d = f.contentDocument; try { visualOrder(findBody(d)); } catch (x) { } return d && d.documentElement ? new DOMParser().parseFromString(d.documentElement.outerHTML, 'text/html') : null; } catch (e) { return null; }
      }
      function end(d) { if (fin) return; fin = true; clearInterval(iv); setTimeout(function () { f.remove(); }, 50); d ? res(d) : rej(new Error('페이지를 열지 못했어요')); }
      var iv = setInterval(function () {
        var d; try { d = f.contentDocument; } catch (e) { d = null; }
        var ready = d && d.readyState !== 'loading' && d.location && d.location.href !== 'about:blank';
        if (ready) {
          var ok = false;
          try {
            var b = findBody(d), hl = b ? hanLen(lines(b).join('')) : 0, el2 = Date.now() - t0, nx = hl ? findLink(d, url, 'next', linkCands(d, url)) : null;
            // 짧은 화(한두 문장)도 너무 오래 기다리지 않게: 다 불러온 뒤 잠깐만 더 보고 넘어감
            if (hl !== lastHl) { lastHl = hl; lastCh = Date.now(); }
            var calm = Date.now() - lastCh; // 글자 수가 한동안 그대로면 다 그려진 것
            ok = hl > 150 ? (nx || el2 > 3000) : hl >= 4 && d.readyState === 'complete' && calm > 2500 && (nx ? el2 > 5000 : el2 > 8000);
            if (ok && minWait && (el2 < minWait || d.readyState !== 'complete')) ok = false;
          } catch (e) { }
          if (ok) return end(snap());
        }
        if (Date.now() - t0 > 15000) end(ready ? snap() : null);
      }, 400);
      f.src = url;
      document.documentElement.appendChild(f);
    });
  }
  // 주소 규칙으로 이웃 화 추측: 1화→2화 주소의 숫자 차이를 기억해 두었다가 다음에 적용
  function urlTokens(u) { return String(u).split(/(\d+)/); }
  function recordPattern(a, b) {
    var A = urlTokens(a), B = urlTokens(b);
    if (A.length !== B.length) return;
    var diff = [];
    for (var i = 1; i < A.length; i += 2) if (A[i] !== B[i]) diff.push(i);
    for (i = 0; i < A.length; i += 2) if (A[i] !== B[i]) return; // 숫자 말고 다른 부분이 다르면 규칙 없음
    if (diff.length !== 1) return;
    var d = +B[diff[0]] - +A[diff[0]];
    if (d === 0 || Math.abs(d) > 1000) return;
    var P = gget('pat', {}) || {}; P[hostOf(a)] = { n: A.length, pos: A.length - diff[0], d: d }; gset('pat', P);
  }
  function guessUrl(u, kind) {
    var p = (gget('pat', {}) || {})[hostOf(u)]; if (!p) return null;
    var T = urlTokens(u); if (T.length !== p.n) return null;
    var i = T.length - p.pos, v = +T[i] + (kind === 'next' ? p.d : -p.d);
    if (!(i % 2) || v < 0) return null;
    var str = String(v); if (T[i].length > str.length && T[i][0] === '0') str = (Array(T[i].length + 1).join('0') + str).slice(-T[i].length);
    T[i] = str; return T.join('');
  }
  // 같은 화가 다시 나오는지 확인용 지문 (주소가 달라도 내용이 같으면 같은 화)
  function fpOf(lines) { return lines.length + ':' + lines.slice(0, 3).join('').slice(0, 120) + '|' + lines.slice(-2).join('').slice(-60); }
  function looksLikeList(lines) { // 목차·작품 소개 페이지를 화로 착각하지 않게
    if (lines.length < 8) return false;
    var n = lines.filter(function (l) { return l.length < 60 && /^\s*(第\s*[\d一二三四五六七八九十百千零〇两]+\s*[章回节節话話]|(chapter|ch|episode)\.?\s*\d+|\d{1,4}([\.、\s]|$))/i.test(l); }).length;
    return n / lines.length > 0.5;
  }
  // 사이트가 막아도(403 등) 이미 번역해 둔 화는 저장된 번역으로 바로 보여 줌. 이전·다음 화는 주소 규칙이나 목차로 찾음
  function cachedOnly(url, limit) {
    var e = cacheHas(url); if (!e || idxBad(ckey(url))) return null;
    if (limit === undefined && arguments.length < 2) return true;
    var L = libAll(), w = e.w && L[e.w] || {};
    var ch = { url: url, id: e.w || workKey(url, w.book || '', w.toc), book: w.book || '', toc: w.toc || null, title: e.t || '', lines: [], links: [], cachedOnly: 1 };
    var gn = guessUrl(url, 'next'), gp = guessUrl(url, 'prev'); if (gn) { ch.next = gn; ch.guessed = 1; } if (gp) ch.prev = gp;
    ch.fp = 'c:' + ckey(url);
    if (limit !== 0) startTranslate(ch, null, null, limit);
    return ch;
  }
  // from: 이 주소로 오게 한 앞 화(나뉜 화의 앞 페이지면, 받아 온 게 정말 그다음 페이지인지 확인)
  async function prefetch(url, limit, asNext, force, from) {
    if (asNext && !force && chapters.some(function (c) { return ckey(c.ch.url) === ckey(url) || (c.ch.toc && ckey(c.ch.toc) === ckey(url)); }))
      return { err: new Error('마지막 화인 것 같아요'), last: true }; // 다음 화 링크가 지금 화나 목차를 가리킴
    try {
      var ch = null, err = null;
      try { ch = chapterFull(await getDoc(url), url); } catch (e) { err = e; }
      if (ch && ch.pageImg) { // 그림 '다음 페이지' 버튼의 진짜 주소는 페이지를 실제로 열어야 나옴
        try { var lv = chapterFull(await getDocLive(url, 2500), url); if (lv.lines.length) ch = lv; else throw 0; }
        catch (e) { ch.next = ch.next0; ch.part = null; ch.pageImg = false; } // 못 열면 페이지는 포기하고 다음 화로 (엉뚱한 화로 가지 않게)
      }
      if (ch && from && from.part && from.part[0] < from.part[1] && !(ch.title === from.title && (!ch.part || ch.part[0] === from.part[0] + 1))) {
        // 앞 페이지의 '다음 페이지' 주소가 엉뚱한 화로 갔음: 앞 페이지를 실제로 열어 버튼 주소를 다시 읽음 (스크립트가 주소를 넣는 사이트)
        var fl = null; try { fl = chapterFull(await getDocLive(from.url, 2500), from.url); } catch (e) { }
        if (fl && fl.next && ckey(fl.next) !== ckey(url) && fl.part && fl.part[0] < fl.part[1]) { from.next = fl.next; return prefetch(fl.next, limit, asNext, force, null); }
        from.part = null; // 그래도 안 되면 페이지는 포기하고 목차 순서대로
        return { err: new Error('다음 페이지를 찾지 못했어요'), last: true };
      }
      if (!ch && cachedOnly(url)) return cachedOnly(url, limit); // 막혔어도 번역해 둔 화면 기다리지 않고 바로 (이전 화, 다음 화도)
      // 원본에 본문이 없거나 다음 화 링크가 없으면, 진짜로 열어서 다시 확인
      if (!ch || !ch.next || hanLen(ch.lines.join('')) < 200) {
        try {
          var ch2 = chapterFull(await getDocLive(url), url);
          if (!ch || hanLen(ch2.lines.join('')) >= hanLen(ch.lines.join(''))) ch = ch2;
          else { ch.next = ch.next || ch2.next; ch.prev = ch.prev || ch2.prev; ch.links = ch2.links.length > ch.links.length ? ch2.links : ch.links; ch.toc = ch.toc || ch2.toc; }
        } catch (e2) { if (!ch) throw err || e2; }
      }
      // 한두 문장뿐인 짧은 화(나눠진 페이지의 끝 등)는 정상. 이전/다음 화 링크도 없이 글이 거의 없을 때만 막힌 페이지로 봄
      var hl = hanLen(ch.lines.join(''));
      if ((hl < 4 || (hl < 30 && ch.lines.join('').length < 60 && !ch.next && !ch.prev)) && cachedOnly(url)) return cachedOnly(url, limit);
      if (hl < 4 || (hl < 30 && ch.lines.join('').length < 60 && !ch.next && !ch.prev)) {
        var ee = new Error('본문을 불러오지 못했어요. 사이트가 잠시 막았거나 인증 화면이 떴을 수 있어요'); ee.empty = true; throw ee;
      }
      if (!ch.title) { // 제목을 못 읽었으면: 다음 화로 불러온 경우 앞 화 번호 + 1
        var pv = asNext && chapters[chapters.length - 1], pn0 = pv ? chNum(pv.title || '') : null;
        ch.title = pn0 != null && pn0 >= 1 && pn0 % 1 === 0 ? '第' + (pn0 + 1) + '章' : '';
      }
      if (!ch.next) { var g = guessUrl(url, 'next'); if (g) { ch.next = g; ch.guessed = 1; } }
      if (!ch.prev) { var gp = guessUrl(url, 'prev'); if (gp) ch.prev = gp; }
      ch.fp = fpOf(ch.lines);
      if (asNext && !force) { // 다음 화로 불러온 경우: 이미 본 화이거나 목차 페이지면 '마지막 화' (직접 고른 링크면 그대로 믿음)
        var dup = chapters.some(function (c) { return c.fp === ch.fp || ckey(c.ch.url) === ckey(ch.url) || (c.ch.toc && ckey(c.ch.toc) === ckey(ch.url)); });
        if (!siteNotice(ch.lines) && (dup || looksLikeList(ch.lines))) return { err: new Error('마지막 화인 것 같아요'), last: true };
      }
      if (limit !== 0) startTranslate(ch, null, null, limit); return ch;
    }
    catch (e) { var co = cachedOnly(url) ? cachedOnly(url, limit) : null; return co || { err: e }; } // 사이트가 막아도 번역해 둔 화면 그걸로 (이전 화, 다음 화도)
  }
  // 제목 앞의 화 번호 부분(027 / 제27화 / 第二十七章 / (2/2) 등)을 떼고 소제목만
  function stripNum(t) {
    return String(t || '').replace(/^\s*(chapter|chap|ch|episode|ep)\.?\s*\d+\s*/i, '').replace(/^\s*(제\s*)?\d+\s*(화|장|회|편)?\s*/, '').replace(/^\s*第\s*[\d零〇一二三四五六七八九十百千两]+\s*[章回节節话話卷集篇]\s*/, '')
      .replace(/[(（]\s*\d+\s*\/\s*\d+\s*[)）]/, '').replace(/^\s*[:：.\-—·、]\s*/, '').replace(/^(開始閱讀|开始阅读)$/, '').trim();
  }
  function titleParts(t) {
    var m = String(t).match(/^\s*((?:제\s*)?[\d,]+\s*[화장회편]|第\s*[\d一二三四五六七八九十百千零〇两]+\s*[章回节節话話])\s*[:：.\-—]?\s*(.*)$/);
    return m && m[2] ? { label: m[1].replace(/\s+/g, ''), name: m[2] } : { label: '', name: t };
  }
  function setTitle(item, t) {
    item.title = t; var tp = titleParts(applyRep(t));
    if (item.cont) { // 같은 화의 다음 쪽: 큰 제목 대신 '이어서' 표시
      item.chl.textContent = (tp.label || tp.name) + ' 이어서' + (item.ch.part ? ' (' + item.ch.part[0] + (item.ch.part.open ? '' : '/' + item.ch.part[1]) + '쪽)' : '');
      item.chl.style.display = ''; item.cht.textContent = tp.name; item.cht.style.display = 'none'; return;
    }
    item.chl.textContent = tp.label; item.chl.style.display = tp.label ? '' : 'none'; item.cht.textContent = tp.name;
  }
  // after: 이 화 바로 뒤에 끼워 넣음 (빠진 페이지 채우기)
  function show(ch, old, keep, keepTitle, after) {
    var sec = el('section'), chl = el('div', 'chl'), cht = el('h2', 'cht'), meta = el('div', 'meta');
    sec.appendChild(chl); sec.appendChild(cht); sec.appendChild(meta);
    var item = { ch: ch, sec: sec, chl: chl, cht: cht, meta: meta, title: ch.title, done: false, failed: false, nextP: null, chunks: makeChunks(ch), v: null, fp: ch.fp || fpOf(ch.lines) };
    var prevIt = old ? chapters[chapters.indexOf(old) - 1] : after || chapters[chapters.length - 1];
    item.cont = !!((ch.part && ch.part[0] > 1) || (prevIt && prevIt.ch.title && prevIt.ch.title === ch.title));
    if (item.cont) sec.classList.add('cpart');
    setTitle(item, ch.title);
    // 원문을 덩어리별로 미리 깔아둠 (첫 덩어리의 첫 줄은 제목이라 제외)
    var grps = item.chunks.map(function (lines, ci) {
      var g = el('div', 'grp');
      (ci === 0 ? lines.slice(1) : lines).forEach(function (l) { g.appendChild(el('p', 'src', l)); });
      sec.appendChild(g); return g;
    });
    var oi = old ? chapters.indexOf(old) : -1;
    var ai = after ? chapters.indexOf(after) : -1;
    if (oi >= 0) { old.sec.replaceWith(sec); chapters[oi] = item; }
    else if (ai >= 0) { var sp = el('div', 'sep', '＊　＊　＊'); after.sec.after(sp); sp.after(sec); chapters.splice(ai + 1, 0, item); }
    else { wrap.appendChild(sec); chapters.push(item); }
    fixNav(item); if (!tocListOf(item)) ensureToc(item);
    var notice = ch.lines.length ? siteNotice(ch.lines) : '';
    if ((!ch.lines.length && !ch.cachedOnly) || notice) { // 본문 없음 / 사이트 안내문뿐: 번역 대신 안내
      meta.remove(); item.failed = true; item.empty = true;
      var er0 = el('div', 'er', notice ? '사이트에 이 화 본문이 없어요. 사이트가 띄운 안내문: "' + notice.slice(0, 60) + '" (이 화 내용이 빠졌거나 아직 등록되지 않았다는 뜻이에요. 사이트가 고치는 중일 수 있어요.)'
        : '본문을 불러오지 못했어요. 사이트가 잠시 막았거나 인증 화면이 떴을 수 있어요.'); sec.appendChild(er0);
      var r0 = el('div', 'endrow');
      var b1 = el('button', 'btn pri', '다시 불러오기'); b1.dataset.act = 'refetch'; b1._item = item; r0.appendChild(b1);
      if (notice && ch.next) { var b3 = el('button', 'btn', '이 화 건너뛰고 다음 화'); b3.dataset.act = 'skipNext'; b3._item = item; r0.appendChild(b3); }
      var b2 = el('button', 'btn', '원본 페이지로 열기'); b2.dataset.act = 'openReal'; b2.dataset.u = ch.url; r0.appendChild(b2);
      sec.appendChild(r0); updateTail();
      return Promise.resolve(item);
    }
    var P0 = pending[ch.url];
    if (P0 && P0.ctl.limit != null) { // 앞부분만 미리 번역해 둔 화: 나머지도 번역
      P0.ctl.limit = null;
      if (P0.finished) { delete pending[ch.url]; keep = keep || P0.parts; keepTitle = keepTitle || P0.title; }
    }
    var P = startTranslate(ch, keep, keepTitle), t0 = Date.now(), doneN = 0, total = grps.length, stuckShown = false;
    P.ctl.onStatus = function () { };
    item.P = P;
    meta.innerHTML = '<span class="dot"></span><span>번역 중</span>';
    var tm = setInterval(function () {
      if (!meta.isConnected) { clearInterval(tm); return; }
      meta.children[1].textContent = '번역 중 ' + doneN + '/' + total + ', ' + Math.round((Date.now() - t0) / 1000) + '초' + (P.ctl.status === '응답 기다리는 중' ? (Date.now() - P.ctl.statusTs > 15000 ? ', 응답 기다리는 중 (' + Math.round((Date.now() - P.ctl.statusTs) / 1000) + '초째)' : '') : P.ctl.status ? ', ' + P.ctl.status : '');
      // 45초 넘게 진행이 없으면 '이어서 다시 시도' 버튼
      if (!stuckShown && Date.now() - Math.max(P.lastProg || 0, t0) > 45000) {
        stuckShown = true;
        var b = el('button', 'mini', '멈춘 것 같아요. 이어서 다시 시도'); b.dataset.act = 'resume'; b._item = item; b.style.marginLeft = '6px'; meta.appendChild(b);
      }
      // 3분 넘게 아무 진행이 없으면 알아서 이어서 다시 시도 (화면을 보고 있을 때, 최대 2번)
      if (Date.now() - Math.max(P.lastProg || 0, t0) > 180000 && document.visibilityState === 'visible' && (item.autoR || 0) < 2) {
        clearInterval(tm); var n = (item.autoR || 0) + 1; toast('번역이 멈춰서 이어서 다시 시도할게요');
        restartTranslate(item).then(null, function () { }); var ni = chapters.find(function (c) { return c.ch.url === item.ch.url; }); if (ni) ni.autoR = n;
      }
    }, 1000);
    var gi = {};
    function fillGroup(ci, ls, t) {
      setTitle(item, t);
      var whole = ci === -1;
      if (whole) { grps.forEach(function (g, k) { if (k) g.remove(); }); grps = [grps[0]]; ci = 0; }
      var g = grps[ci]; if (!g || gi[ci]) return; gi[ci] = 1; doneN = whole ? total : doneN + 1;
      g.innerHTML = '';
      ls.forEach(function (l, k) { var p = trP('tr', l); p.style.animationDelay = Math.min(k, 12) * 25 + 'ms'; p._grp = whole ? -1 : ci; g.appendChild(p); });
    }
    // 글자가 오는 대로: 번역된 줄은 번역으로, 아직 안 온 줄은 원문 그대로
    var pend0 = {}, praf = null;
    function partialGroup(ci, txt) {
      if (gi[ci] || !grps[ci]) return;
      pend0[ci] = txt;
      if (praf) return;
      praf = setTimeout(function () {
        praf = null;
        Object.keys(pend0).forEach(function (k) {
          var c = +k, tx = pend0[k], g = grps[c]; delete pend0[k];
          if (gi[c] || !g) return;
          var src = c === 0 ? item.chunks[0].slice(1) : item.chunks[c];
          if (tx == null) { g.innerHTML = ''; src.forEach(function (l) { g.appendChild(el('p', 'src', l)); }); return; }
          var ls = tx.split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean);
          ls = ls.filter(function (l) { return !NAMES_LINE.test(l); });
          ls = ls.filter(function (l) { var m = l.match(/^\[제목\]\s*(.*)$/); if (m && c === 0 && m[1]) setTitle(item, m[1]); return !m; });
          g.innerHTML = '';
          ls.forEach(function (l) { g.appendChild(trP('tr live', l)); });
          src.slice(ls.length).forEach(function (l) { g.appendChild(el('p', 'src', l)); });
        });
      }, 250);
    }
    Object.keys(P.parts).forEach(function (ci) { fillGroup(+ci, P.parts[ci], P.title); });
    P.subs.push(fillGroup); P.psubs.push(partialGroup);
    updateTail();
    return P.done.then(function (v) {
      if (v && v.partial) { clearInterval(tm); return restartTranslate(item); } // 제한이 풀리기 직전에 끝난 경우
      clearInterval(tm); item.v = v; item.done = true; setTitle(item, v.title);
      var k = 0; [].forEach.call(sec.querySelectorAll('p.tr'), function (p) { p._idx = k++; });
      if (item.pendEd && v && v.lines) { // 번역 중에 고친 문단을 저장본에도
        var ch0 = false; item.pendEd.forEach(function (e) { if (e.p.isConnected && e.p._idx != null && v.lines[e.p._idx] != null) { v.lines[e.p._idx] = e.text; ch0 = true; } });
        item.pendEd = null; if (ch0) cachePut(ch.url, v, ch.id);
      }
      fixBlocked(item); // 예전 버전에서 '번역 차단'으로 남은 문단은 잘게 나눠 다시 번역
      meta.remove();
      var row = el('div', 'endrow'), rt = el('button', 'mini'); rt.innerHTML = I.redo + '이 화 다시 번역'; rt.dataset.act = 'retrans'; rt._item = item;
      var fn = el('button', 'mini'); fn.innerHTML = I.user + '인물 이름 교정'; fn.dataset.act = 'fixNames'; fn._item = item;
      var os = el('button', 'mini'); os.innerHTML = I.ext + '원본 페이지 열기'; os.dataset.act = 'openSrc'; os.dataset.u = ch.url;
      row.appendChild(rt); row.appendChild(fn); row.appendChild(os); sec.appendChild(row);
      if (ch.next && !ch.guessed) recordPattern(ch.url, ch.next);
      if (!ch.next) { var gn = guessUrl(ch.url, 'next'); if (gn) { ch.next = gn; ch.guessed = 1; } }
      if (ch.next) item.nextP = prefetch(ch.next, preLimit(), true, false, ch);
      fillPages(item);
      if (tts.playing) ttsFill(); // 듣는 중이면 번역이 끝난 화를 바로 대기열 뒤에 (화면이 꺼져 있어도 이어 읽게 미리)
      updateTail(); onScroll();
      return item;
    }, function (e) {
      clearInterval(tm);
      if (/취소됨/.test(e.message)) return item; // 새 번역으로 바뀜
      // 잠깐의 문제(시간 초과·네트워크·구글 서버 오류)는 끝난 부분을 살려 두고 알아서 두 번까지 이어서 다시
      if (/시간 초과|네트워크|취소됐어요|API (429|5\d\d)/.test(e.message) && (item.autoR || 0) < 2 && chapters.indexOf(item) >= 0) {
        var n2 = (item.autoR || 0) + 1; toast('잠깐 문제가 있어 이어서 다시 번역할게요');
        var pr = restartTranslate(item); var ni2 = chapters.find(function (c) { return c.ch.url === item.ch.url; }); if (ni2) ni2.autoR = n2;
        return pr;
      }
      item.failed = true; meta.textContent = '';
      var diag = /비어 있어요/.test(e.message) ? ' (찾은 원문 ' + ch.lines.length + '줄)' : ''; // 원문 글은 오류 문구에 넣지 않음
      var em = String(e.message).replace(/^(LIMIT|POLICY|INVENT):\s*/, '') + (/^LIMIT:/.test(e.message) ? ' 끝난 부분은 저장해 뒀어요. 다시 시도하면 남은 부분만 번역해요.' : '');
      var er = el('div', 'er', '번역 실패: ' + em + diag); sec.insertBefore(er, sec.querySelector('.grp'));
      var row = el('div', 'endrow');
      var rb = el('button', 'btn pri', '다시 시도'); rb.dataset.act = 'retry'; rb._item = item; row.appendChild(rb);
      if (/설정|^(POLICY|INVENT):|API 40[1-4]/.test(e.message)) { var sb = el('button', 'btn', '번역 설정 열기'); sb.dataset.act = 'api'; row.appendChild(sb); }
      else if (/비어 있어요/.test(e.message)) { var ob = el('button', 'btn', '원본 페이지로 열기'); ob.dataset.act = 'openReal'; ob.dataset.u = ch.url; row.appendChild(ob); }
      sec.insertBefore(row, er.nextSibling);
      updateTail();
      return item;
    });
  }
  function lastItem() { return chapters[chapters.length - 1]; }
  function updateTail() {
    var L = lastItem(); tail.innerHTML = '';
    if (!L || !L.done) return;
    if (!L.ch.next && L.ch.pageMiss) { // 사이트가 '이어짐'이라고 했는데 다음 페이지 주소를 못 찾음
      tail.appendChild(el('div', null, '이 화는 다음 페이지가 더 있는데, 그 주소를 찾지 못했어요.'));
      var po = el('button', 'btn pri', '이 페이지를 원본으로 열어 이어 번역'); po.dataset.act = 'openReal'; po.dataset.u = L.ch.url; tail.appendChild(po);
      var pp = el('button', 'btn', '다음 페이지 링크 고르기'); pp.dataset.act = 'pick'; pp.dataset.k = 'next'; pp.style.marginLeft = '8px'; tail.appendChild(pp); return;
    }
    if (!L.ch.next) {
      tail.appendChild(el('div', null, '다음 화 링크를 자동으로 찾지 못했어요.'));
      var pb = el('button', 'btn pri', '다음 화 링크 고르기'); pb.dataset.act = 'pick'; pb.dataset.k = 'next'; tail.appendChild(pb); return;
    }
    if (appending) { tail.appendChild(el('div', 'spin', '다음 화 불러오는 중')); return; }
    if (L.isLast) {
      tail.appendChild(el('div', null, '마지막 화까지 읽었어요.'));
      var rc = el('button', 'btn', '새 화가 있는지 다시 확인'); rc.dataset.act = 'nextRetry'; tail.appendChild(rc);
      // 잘못 '마지막 화'로 본 경우: 다음 화 링크를 직접 고르거나 붙여넣기, 또는 원본 페이지에서 직접 확인
      var row = el('div', 'endrow'); row.style.justifyContent = 'center'; row.style.marginTop = '10px';
      var pk = el('button', 'btn', '다음 화 링크 고르기'); pk.dataset.act = 'pick'; pk.dataset.k = 'next'; pk.dataset.last = '1'; row.appendChild(pk);
      var orl = el('button', 'btn', '원본 페이지 보기'); orl.dataset.act = 'openPlain'; orl.dataset.u = L.ch.url; row.appendChild(orl);
      tail.appendChild(row); return;
    }
    if (L.nextErr) {
      tail.appendChild(el('div', 'er', '다음 화를 불러오지 못했어요: ' + L.nextErr));
      var b = el('button', 'btn pri', '다시 시도'); b.dataset.act = 'nextRetry'; tail.appendChild(b);
      var bo = el('button', 'btn', '원본 페이지로 열기'); bo.dataset.act = 'openReal'; bo.dataset.u = L.ch.next; bo.style.marginLeft = '8px'; tail.appendChild(bo); return;
    }
    var nb = el('button', 'btn pri'); nb.innerHTML = '다음 화 이어서 읽기' + I.next; nb.dataset.act = 'next'; tail.appendChild(nb);
  }
  // 화 페이지에서 다음 화 링크를 못 찾으면 목차에서 지금 화 바로 다음 칸을 씀
  // 이전·다음 화를 목차 순서에 맞춤: 화 페이지의 링크가 목차에 있는 다른 화로 건너뛰면 목차 이웃으로 바로잡음
  // (링크가 목차에 없는 주소면 '나뉜 화의 다음 쪽'일 수 있어서 그대로 둠)
  function tocUrlOf(it) { return it.ch.toc || ((libAll()[it.ch.id] || {}).toc) || null; }
  function tocListOf(it) { var tu = tocUrlOf(it); return tu && tocMem[tu] && tocMem[tu].length ? tocMem[tu] : null; }
  var tocLoading = {}, tocFail = {};
  function ensureToc(it) {
    var tu = tocUrlOf(it); if (!tu || tocMem[tu] || tocLoading[tu] || tocFail[tu]) return;
    tocLoading[tu] = 1;
    tocGet(tu, it.ch.url).then(function (list) { if (!list || !list.length) tocFail[tu] = 1; })
      .catch(function () { tocFail[tu] = 1; }).then(function () { tocLoading[tu] = 0; });
  }
  // 목차에서 이 화의 자리: 주소로, 없으면 제목으로 (합본은 제목 전체로, 보통 목차는 화 번호로). alt: 번역된 제목 등 다른 제목
  function tocIndex(list, ch, alt) {
    var k = ckey(ch.url), i = -1;
    list.forEach(function (c, j) { if (i < 0 && ckey(c.u) === k) i = j; });
    if (i >= 0) return i;
    if (tocGrouped(list)) return tocTitleHit(list, ch.title || alt || '');
    var n = chNum(ch.title || ''); if (n == null && alt) n = chNum(alt);
    if (n != null) list.forEach(function (c, j) { if (i < 0 && chNum(c.t) === n) i = j; });
    return i;
  }
  function fixNav(it) {
    if (!it || !it.ch || it.ch.part && it.ch.part[0] < it.ch.part[1]) return; // 나뉜 화의 앞쪽은 페이지 링크(다음 쪽)를 따름
    var list = tocListOf(it); if (!list) return;
    var i = tocIndex(list, it.ch); if (i < 0) return;
    var inToc = {}; list.forEach(function (c) { inToc[ckey(c.u)] = 1; });
    var tn = i + 1 < list.length ? list[i + 1].u : null, tp = i > 0 ? list[i - 1].u : null;
    if (tn && ckey(it.ch.next || '') !== ckey(tn) && !(it.ch.next && !inToc[ckey(it.ch.next)] && contOf(it.ch.url, it.ch.next))) {
      cancelPre(it.ch.next); // 잘못 짚은 다음 화를 미리 번역하던 건 멈춤
      it.ch.next = tn; it.ch.guessed = 0; it.nextP = null; it.isLast = false; it.forceNext = true;
      if (it === lastItem()) kickPre();
    }
    if (tp && ckey(it.ch.prev || '') !== ckey(tp) && !(it.ch.prev && !inToc[ckey(it.ch.prev)] && contOf(it.ch.prev, it.ch.url))) it.ch.prev = tp;
  }
  // b가 a의 다음 쪽(같은 화의 2쪽 등)처럼 보이는지: 확장자를 뗀 주소가 a 뒤에 _2, -2, /2, ?page=2 같은 것만 붙은 모양
  function contOf(a, b) {
    function base(u) { return String(u || '').replace(/#.*$/, '').replace(/\.(s?html?|php)$/i, '').replace(/\/$/, ''); }
    var A = base(a).replace(/[?].*$/, ''), B = base(b);
    return B !== A && B.indexOf(A) === 0 && /^([_\-\/]\d{1,3}|[?&](page|p|pg)=\d+)$/i.test(B.slice(A.length).replace(/\.(s?html?|php)$/i, ''));
  }
  async function tocNext(it) {
    var tu = it.ch.toc || ((libAll()[it.ch.id] || {}).toc); if (!tu) return null;
    var list = tocMem[tu];
    if (!list) { try { list = await tocGet(tu, it.ch.url); } catch (e) { return null; } }
    if (!list || !list.length) return null;
    var i = tocIndex(list, it.ch, it.title);
    if (i < 0 || i + 1 >= list.length) return null;
    var nu = list[i + 1].u;
    return chapters.some(function (c) { return ckey(c.ch.url) === ckey(nu); }) ? null : nu;
  }
  async function appendNext() {
    var L = lastItem();
    if (L && L.ch.pageMiss && !L.ch.next) { updateTail(); return null; } // 다음 페이지를 못 찾은 화: 목차의 다음 화로 건너뛰지 않음
    if (L && (L.done || L.skipped) && !appending && (!L.ch.next || L.isLast) && !L._tocTried) { // 링크가 없거나 '마지막 화'로 봤으면 목차로 한 번 확인
      L._tocTried = 1; var tn = await tocNext(L);
      if (tn) { L.ch.next = tn; L.isLast = false; L.forceNext = true; L.nextP = null; L.ch.guessed = 0; }
    }
    if (!L || !(L.done || L.skipped) || appending || !L.ch.next || L.isLast) return null;
    appending = true; L.nextErr = null; updateTail();
    if (!L.nextP) { L.nextP = prefetch(L.ch.next, null, true, L.forceNext, L.ch); L.forceNext = false; }
    var g0 = viewGen, nch = await L.nextP;
    if (g0 !== viewGen) return null; // 그사이 다른 화(서재·목차)로 바뀜
    appending = false;
    if (nch.err) {
      if (nch.last) {
        if (!L._tocTried) { L._tocTried = 1; var tn2 = await tocNext(L); if (tn2 && tn2 !== L.ch.next) { L.ch.next = tn2; L.forceNext = true; L.nextP = null; return appendNext(); } }
        L.isLast = true; L.nextP = null; updateTail(); toast('마지막 화까지 읽었어요'); return null;
      }
      if (L.ch.guessed) { L.ch.next = null; L.ch.guessed = 0; L.nextP = null; updateTail(); return null; }
      L.nextErr = nch.err.message; L.nextP = null; updateTail(); return null;
    }
    if (chapters.some(function (c) { return c.ch.url === nch.url; })) { L.ch.next = null; updateTail(); toast('다음 화 링크가 이미 읽은 화를 가리켜요'); return null; }
    wrap.appendChild(el('div', 'sep', '＊　＊　＊'));
    show(nch);
    return lastItem();
  }
  var progScroll = 0;
  function scrollToItem(it) { progScroll = Date.now(); sc.scrollTo({ top: Math.max(0, it.sec.offsetTop - 30), behavior: 'smooth' }); }
  function curIndex() {
    var y = sc.scrollTop + sc.clientHeight * 0.3, idx = 0;
    for (var i = 0; i < chapters.length; i++) { if (chapters[i].sec.offsetTop <= y) idx = i; }
    return idx;
  }
  // 화 하나만 새로 열기 (서재 · 목차 · 이전 화에서)
  var viewGen = 0;
  // 이 주소가 속한 작품의 번역해 둔 화들 (최근에 번역한 것 먼저)
  function workCached(url, wid) {
    var L = libAll(), I = cIndex(), k0 = ckey(url), id = wid || null, d0 = workId(url);
    if (!id) Object.keys(L).some(function (i) { var w = L[i]; if (w && w.last && ckey(w.last.url) === k0) { id = i; return true; } return false; });
    if (!id && I[k0]) id = I[k0].w;
    if (!id) Object.keys(L).some(function (i) { var w = L[i]; if (w && w.last && workId(w.last.url) === d0) { id = i; return true; } return false; }); // 같은 폴더의 작품
    if (!id) return [];
    return Object.keys(I).filter(function (k) { return I[k] && I[k].w === id && !I[k].b; }).sort(function (a, b) { return (I[b].ts || 0) - (I[a].ts || 0); });
  }
  // 화를 못 열었을 때: 이유와 함께 다시 시도, 그 사이트에서 직접 열기, 번역해 둔 화 보기
  function openFail(url, err, wid) {
    var host = ''; try { host = new URL(url).host; } catch (e) { }
    var other = host && host !== location.host, m = String(err && err.message || err);
    tail.innerHTML = '';
    tail.appendChild(el('div', 'er', /\b403\b/.test(m) && other ? host + '이(가) 다른 사이트의 탭에서 보내는 요청을 막았어요 (403). 그 사이트에서 직접 열면 돼요.' : '불러오지 못했어요: ' + m));
    var row = el('div', 'endrow'); row.style.justifyContent = 'center'; row.style.marginTop = '12px';
    var b = el('button', 'btn' + (other ? '' : ' pri'), '다시 시도'); b.dataset.act = 'open'; b.dataset.u = url; row.appendChild(b);
    var o = el('button', 'btn' + (other ? ' pri' : ''), other ? host + '에서 열기' : '원본 페이지로 열기'); o.dataset.act = 'openReal'; o.dataset.u = url; row.appendChild(o);
    tail.appendChild(row);
    var cc = workCached(url, wid);
    if (cc.length) { var c = el('button', 'btn', '번역해 둔 화 보기 (' + cc.length + '화)'); c.dataset.act = 'open'; c.dataset.u = cc[0]; c.style.marginTop = '10px'; tail.appendChild(c); }
  }
  // 서재에 있는 작품의 화를 열 때: 화 페이지를 받는 동안 그 작품의 목차도 같이 받기 시작
  function tocEarly(url) {
    try {
      var L = libAll(), I = cIndex(), k0 = ckey(url), id = I[k0] && I[k0].w, d0 = workId(url);
      if (!id) Object.keys(L).some(function (i) { var w = L[i]; if (w && w.last && (ckey(w.last.url) === k0 || workId(w.last.url) === d0)) { id = i; return true; } return false; });
      var w = id && L[aliasOf(id)];
      if (w && w.toc) tocGet(w.toc, url).catch(function () { });
    } catch (e) { }
  }
  async function openChapter(url, from, para) {
    if (tts.playing) ttsStop(true); // 다른 화로 바꾸면 읽기도 멈춤
    var g0 = ++viewGen, wid0 = lastItem() && lastItem().ch.id; appending = false;
    closePage(); closeSheet(); setUI(false);
    wrap.innerHTML = ''; chapters = []; tail.innerHTML = '<div class="spin">불러오는 중</div>'; sc.scrollTop = 0; curShown = -1;
    tocEarly(url);
    var ch = await prefetch(url);
    if (g0 !== viewGen) return; // 더 나중에 연 화가 있음
    if (ch.err) { openFail(url, ch.err, wid0); return; }
    show(ch).then(function (it) { if (it && it.done && from === 'lib') restorePos(it); if (it && para != null) goPara(it, para); });
  }

