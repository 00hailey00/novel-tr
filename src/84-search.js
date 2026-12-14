  // ===================== 검색: 이 작품에서 번역해 둔 화 안에서 =====================
  var sQ = '', sData = null;
  function openSearch() {
    var it = chapters[curIndex()] || lastItem(); if (!it) return;
    var wid = it.ch.id, I0 = cIndex();
    openPage('search', '검색'); edBtn.style.display = 'none';
    sData = Object.keys(I0).filter(function (k) { return I0[k].w === wid; }).map(function (k) { return { u: k, t: I0[k].t || '', n: chNum(I0[k].t || ''), ts: I0[k].ts, L: null }; })
      .sort(function (a, b) { return (a.n == null ? 1e9 : a.n) - (b.n == null ? 1e9 : b.n) || a.ts - b.ts; });
    pgB.innerHTML = '<div class="srch"><input type="search" enterkeyhint="search" placeholder="번역해 둔 ' + sData.length + '화에서 찾기" autocomplete="off"></div><div class="sres"></div>';
    var inp = pgB.querySelector('input'), tm = 0;
    inp.value = sQ;
    inp.addEventListener('input', function () { clearTimeout(tm); tm = setTimeout(function () { runSearch(inp.value); }, 220); });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { clearTimeout(tm); runSearch(inp.value); inp.blur(); } });
    if (sQ) runSearch(sQ); else setTimeout(function () { try { inp.focus(); } catch (e) { } }, 250);
  }
  function runSearch(q) {
    var box = pgB.querySelector('.sres'); if (!box || pageMode !== 'search') return;
    q = String(q || '').trim(); sQ = q;
    if (!q) { box.innerHTML = ''; return; }
    var ql = q.toLowerCase(), out = [], hits = 0, chs = 0, MAX = 300;
    sData.forEach(function (c) {
      if (hits >= MAX) return;
      if (!c.L) { var v = cacheGet(c.u); c.L = v && v.lines && !isBadV(v) ? v.lines.map(applyRep) : []; }
      var rows = [];
      c.L.forEach(function (l, i) {
        if (hits >= MAX) return;
        var low = l.toLowerCase(), at = low.indexOf(ql);
        if (at < 0) return;
        var a = Math.max(0, at - 30), b = Math.min(l.length, at + q.length + 50);
        var snip = (a > 0 ? '…' : '') + esc(l.slice(a, at)) + '<mark>' + esc(l.slice(at, at + q.length)) + '</mark>' + esc(l.slice(at + q.length, b)) + (b < l.length ? '…' : '');
        rows.push('<button class="shit" data-act="sres" data-u="' + esc(c.u) + '" data-i="' + i + '">' + snip + '</button>'); hits++;
      });
      if (rows.length) { chs++; var st = stripNum(c.t); out.push('<div class="sch">' + (c.n != null && c.n >= 1 ? (c.n | 0) + '화' : esc(c.t)) + (st ? ' ' + esc(st) : '') + '</div>' + rows.join('')); }
    });
    box.innerHTML = hits ? '<p class="scnt">' + chs + '화에서 ' + hits + '곳' + (hits >= MAX ? ' (앞쪽 ' + MAX + '곳만 보여요)' : '') + '</p>' + out.join('') : '<p class="scnt">찾지 못했어요</p>';
  }
  function goPara(it, i) {
    var p = null; [].forEach.call(it.sec.querySelectorAll('p.tr'), function (x) { if (x._idx === +i) p = x; });
    if (!p) return;
    progScroll = Date.now();
    sc.scrollTop = Math.max(0, sc.scrollTop + p.getBoundingClientRect().top - sc.getBoundingClientRect().top - sc.clientHeight / 3);
    p.classList.add('hit'); setTimeout(function () { p.classList.remove('hit'); }, 2200);
  }

