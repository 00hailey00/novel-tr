  // ===================== 시트: 문단 =====================
  var holdP = null;
  function openPara(p) {
    holdP = p; p.classList.add('hold'); pn.dataset.mode = 'para';
    var it = itemOf(p), hist = p._hist && p._hist.length;
    var h = '<div class="grab"></div><div class="hd"><h3>이 문단</h3><button class="x" data-act="close" aria-label="닫기">' + I.x + '</button></div>' +
      '<div class="quote">' + esc(p.textContent) + '</div>';
    // 화 전체가 끝나기 전이라도, 이 문단의 번역이 다 들어왔으면 다시 번역할 수 있게
    if (it && !p.classList.contains('src') && !p.classList.contains('live')) h += '<button class="wide pri" data-act="paraRetr">' + I.redo + '이 문단만 다시 번역</button>';
    if (hist) h += '<button class="wide" data-act="paraUndo">' + I.undo + '이전 번역으로 되돌리기</button>';
    h += '<button class="wide" data-act="paraCopy">' + I.copy + '복사</button>';
    if (it && p._idx != null) h += '<button class="wide" data-act="srcOpen">' + I.aa + '원문 보고 용어 추가</button>';
    if (it) h += '<button class="wide" data-act="card">' + I.img + '사진으로 저장</button>';
    if (it && it.v && p._idx != null) h += '<button class="wide" data-act="paraDelAsk">' + I.x + '이 문단 지우기</button>';
    pn.innerHTML = h; pn.scrollTop = 0; showSheet();
  }
  // 원문 보기: 글자(영어는 단어)를 눌러 시작과 끝을 고르면 그 말을 번역 지침(용어집)에 넣을 수 있음
  var srcSel = null;
  // 문단의 원문. 번역 중에 쓴 원문이 있으면 거기서, 저장된 번역으로만 연 화(사이트가 막은 화)는 원문 페이지를 다시 받아서.
  // 줄 수가 번역과 딱 맞지 않아 위치를 짐작한 경우엔 앞뒤 문단도 같이 보여 줌 (한 줄 어긋나도 고를 수 있게)
  async function srcLinesOf(it) {
    if (it.ch.lines && it.ch.lines.length) return it.ch.lines;
    if (it._srcLines) return it._srcLines;
    var u = it.ch.url, docs = [];
    if (ckey(u) === ckey(location.href)) docs.push(function () { return new DOMParser().parseFromString(document.documentElement.outerHTML, 'text/html'); });
    docs.push(function () { return getDoc(u); }, function () { return getDocLive(u); });
    for (var i = 0; i < docs.length; i++) {
      try { var L = chapterFull(await docs[i](), u).lines || []; if (L.join('').length > 60) return (it._srcLines = L); } catch (e) { }
    }
    return null;
  }
  // 원문 줄과 번역 문단 잇기: 번역이 문단을 합치거나 나누고, 원문 쪽에 사이트 안내 줄이 끼어 있어도 맞게.
  // 위치 비율로 짐작하면 문단 수가 조금만 달라도 뒤로 갈수록 엉뚱한 줄이 나옴 → 길이와 따옴표 수로 순서를 지키며 맞추기 (Gale-Church 방식)
  // 돌려주는 값: 문단마다 [원문 시작 줄, 끝 줄(포함하지 않음)]
  function alignSrc(lines, paras) {
    var n = lines.length, m = paras.length;
    function len(t) { return String(t || '').replace(/\s+/g, '').length; }
    function qc(t) { return (String(t || '').match(/[“”"「」『』]/g) || []).length; }
    var ls = lines.map(len), ps = paras.map(len), lq = lines.map(qc), pq = paras.map(qc);
    var sl = ls.reduce(function (a, b) { return a + b; }, 0), sp = ps.reduce(function (a, b) { return a + b; }, 0), r = sp / Math.max(1, sl);
    var W = m + 1, D = new Float64Array((n + 1) * W).fill(Infinity), B = new Int8Array((n + 1) * W);
    var MV = [[1, 1, 0], [2, 1, 1.5], [1, 2, 1.5], [3, 1, 3], [1, 3, 3], [1, 0, 0], [0, 1, 0]];
    D[0] = 0;
    for (var i = 0; i <= n; i++) for (var j = 0; j <= m; j++) {
      var d0 = D[i * W + j]; if (d0 === Infinity) continue;
      for (var k = 0; k < MV.length; k++) {
        var di = MV[k][0], dj = MV[k][1], i2 = i + di, j2 = j + dj; if (i2 > n || j2 > m) continue;
        var cs = 0, ct = 0, qs = 0, qt = 0, x;
        for (x = i; x < i2; x++) { cs += ls[x]; qs += lq[x]; }
        for (x = j; x < j2; x++) { ct += ps[x]; qt += pq[x]; }
        var c;
        if (!dj) c = 2 + Math.sqrt(cs) / 2; // 번역에 없는 원문 줄 (사이트 안내문 등)
        else if (!di) c = 2 + Math.sqrt(ct / Math.max(r, 0.1)) / 2; // 원문에 없는 번역 문단
        else { var e = r * cs; c = MV[k][2] + 2.5 * Math.abs(ct - e) / Math.sqrt(e + ct + 8) + Math.abs(qs - qt); }
        var v = d0 + c, at = i2 * W + j2;
        if (v < D[at]) { D[at] = v; B[at] = k + 1; }
      }
    }
    var out = new Array(m), ci = n, cj = m;
    while (ci > 0 || cj > 0) {
      var mv = MV[B[ci * W + cj] - 1]; if (!mv) break;
      var pi = ci - mv[0], pj = cj - mv[1];
      for (var y = pj; y < cj; y++) out[y] = [pi, ci];
      ci = pi; cj = pj;
    }
    for (var z = 0; z < m; z++) if (!out[z]) out[z] = [0, 0];
    return out;
  }
  // 번역 문단 p에 맞는 원문 줄 범위 {a, b} (b는 포함하지 않음). 줄 수가 같으면 순서대로, 다르면 길이로 맞춤
  function locate(lines, sib, p) {
    var j = sib.indexOf(p); if (j < 0) j = 0;
    if (lines.length === sib.length) return { a: j, b: j + 1 };
    var al = alignSrc(lines, sib.map(function (x) { return x.textContent; })), r = al[j];
    if (r[1] > r[0]) return { a: r[0], b: r[1] };
    for (var d = 1; d < sib.length; d++) { // 원문에 짝이 없는 문단: 앞뒤 문단의 원문 사이 줄
      var x = al[j - d], y = al[j + d];
      if (x && x[1] > x[0]) { var i1 = Math.min(lines.length - 1, x[1]); return { a: i1, b: i1 + 1 }; }
      if (y && y[1] > y[0]) { var i2 = Math.max(0, y[0] - 1); return { a: i2, b: i2 + 1 }; }
    }
    return { a: 0, b: 1 };
  }
  // 원문 줄과 맞출 번역 문단들: 화가 다 끝났으면 화 전체로 (저장할 때와 지금 덩어리 나누는 방식이 달라졌어도 맞게), 번역 중이면 같은 덩어리 안에서
  function srcSet(it, p, all) {
    if (!it.done && p._grp >= 0 && it.chunks && it.chunks[p._grp] && it.chunks[p._grp].length)
      return { lines: it.chunks[p._grp].filter(function (l) { return !/^\[제목\]/.test(l); }), sib: [].filter.call(it.sec.querySelectorAll('p.tr'), function (x) { return x._grp === p._grp; }) };
    return all && all.length ? { lines: all, sib: [].slice.call(it.sec.querySelectorAll('p.tr')) } : null;
  }
  async function getSrc(it, p) {
    var S = srcSet(it, p, await srcLinesOf(it)); if (!S) return null;
    var r = locate(S.lines, S.sib, p);
    return S.lines.slice(r.a, r.b).join('\n');
  }
  async function openSrc(p) {
    var it = itemOf(p); if (!it) return;
    pn.dataset.mode = 'src';
    pn.innerHTML = '<div class="grab"></div><div class="hd"><h3>원문</h3><button class="x" data-act="close" aria-label="닫기">' + I.x + '</button></div><div class="empty">원문을 불러오는 중…</div>';
    pn.scrollTop = 0; showSheet();
    var src = await getSrc(it, p);
    if (pn.dataset.mode !== 'src') return;
    if (!src) { pn.querySelector('.empty').textContent = '이 문단의 원문을 찾지 못했어요.'; return; }
    var en = langOf(src) === 'en', toks = en ? src.split(/(\s+)/) : Array.from(src);
    srcSel = { p: p, toks: toks, a: -1, b: -1, en: en };
    pn.innerHTML = '<div class="grab"></div><div class="hd"><h3>원문</h3><button class="x" data-act="close" aria-label="닫기">' + I.x + '</button></div>' +
      '<div class="srcbox' + (en ? ' en' : '') + '">' + toks.map(function (t, i) { return /^\s+$/.test(t) ? '<span class="sp" data-i="' + i + '">' + t + '</span>' : '<span data-act="srcTok" data-i="' + i + '">' + esc(t) + '</span>'; }).join('') + '</div>' +
      '<div class="quote small">' + esc(p.textContent) + '</div>' +
      '<p class="hint">' + (en ? '단어' : '글자') + '를 눌러 시작과 끝을 고르면 그 말이 아래에 들어가요.</p>' +
      '<div class="glrow"><input class="url glsrc" placeholder="원문 말 (예: ' + (en ? 'Empress Dowager' : '太皇太后') + ')" autocomplete="off" autocapitalize="off" spellcheck="false"><input class="url glko" placeholder="이렇게 번역 (예: ' + (en ? '태후' : '태황태후') + ')" autocomplete="off" enterkeyhint="done"></div>' +
      setChips() +
      '<button class="wide pri" data-act="glAdd">번역 지침에 추가</button>';
    pn.scrollTop = 0;
  }
  function setChips() { // 넣을 세트 고르기 (세트가 없으면 '기본' 세트를 만들어 넣음)
    var sets = glossSets(cfg() || {}); if (!sets.length) return '';
    var cur = prefs.gsel >= 0 && prefs.gsel < sets.length ? prefs.gsel : Math.max(0, sets.findIndex(function (S) { return S.on; }));
    return '<div class="lb">넣을 세트</div><div class="gchips">' + sets.map(function (S, i) { return '<button data-act="glSet" data-v="' + i + '" class="' + (i === cur ? 'on' : '') + (S.on ? '' : ' off') + '">' + esc(S.n || '이름 없음') + '</button>'; }).join('') +
      '<button data-act="glSet" data-v="-1">' + I.plus + '새 세트</button></div><input class="url glnew" placeholder="새 세트 이름 (예: 궁중 칭호)" autocomplete="off" hidden>';
  }
  function srcPaint() {
    if (!srcSel) return;
    var a = Math.min(srcSel.a, srcSel.b), b = Math.max(srcSel.a, srcSel.b);
    [].forEach.call(pn.querySelectorAll('.srcbox [data-i]'), function (x) { var i = +x.dataset.i; x.classList.toggle('sel', a >= 0 && i >= a && i <= b); });
    var term = a >= 0 ? srcSel.toks.slice(a, b + 1).join('').trim() : '';
    if (srcSel.en) term = term.replace(/^[^\w]+|[^\w]+$/g, '').replace(/['’]s$/, ''); // 앞뒤 따옴표, 쉼표, 마침표와 소유격 's 떼기
    var gs = pn.querySelector('.glsrc'), gk = pn.querySelector('.glko'); if (gs) gs.value = term;
    var sb = pn.querySelector('[data-act=glSet].on');
    if (gk && term) { var cur = glossOf(sb ? +sb.dataset.v : 0)[term]; if (cur) gk.value = cur; }
  }
  function glossOf(si) { // 고른 세트에 있으면 그 번역, 없으면 다른 세트에서
    var o = {}, sets = glossSets(cfg() || {});
    function take(S) { glossRows(S.t).forEach(function (l) { (glossPairs(l) || []).forEach(function (p) { o[p[0]] = p[1]; }); }); }
    sets.forEach(function (S, i) { if (i !== si) take(S); }); if (sets[si]) take(sets[si]);
    return o;
  }
  function glossAdd(src, ko, si, newName) {
    var C = cfg() || {}, sets = glossSets(C).map(function (x) { return { n: x.n, on: x.on, t: x.t }; });
    if (si < 0 || !sets[si]) { sets.push({ n: newName || (sets.length ? '새 세트' : '기본'), on: 1, t: '' }); si = sets.length - 1; }
    var S = sets[si], rows = [];
    glossRows(S.t).forEach(function (l) { // 같은 말이 있으면 그 항목만 빼고 나머지는 그대로 둠
      var ps = glossPairs(l); if (!ps || !ps.some(function (p) { return p[0] === src; })) { rows.push(l); return; }
      var rest = ps.filter(function (p) { return p[0] !== src; }); if (rest.length) rows.push(rest.map(function (p) { return p[0] + '=' + p[1]; }).join(', '));
    });
    rows.push(src + '=' + ko); S.t = rows.join('\n');
    var wasOff = !S.on; S.on = 1; // 넣은 말은 바로 쓰이도록 그 세트를 켬
    glossSave(C, sets); prefs.gsel = si; savePrefs();
    return { name: S.n, wasOff: wasOff };
  }
  // 메뉴의 용어집: 세트마다 켜고 끄기, 고치기, 지우기
  var gOpen = -1, gDelAsk = -1;
  function openGloss(keep) {
    pn.dataset.mode = 'gloss';
    var sets = glossSets(cfg() || {});
    var h = '<div class="grab"></div><div class="hd"><h3>용어집</h3><button class="x" data-act="close" aria-label="닫기">' + I.x + '</button></div>' +
      '<p class="hint">켠 세트만 번역에 써요. 원문에 나오는 말만 보내고, 영어 세트는 영어 소설에만 중국어 세트는 중국어 소설에만 써서 둘 다 켜 둬도 괜찮아요.</p>';
    if (!sets.length) h += '<div class="empty">아직 세트가 없어요.</div>';
    sets.forEach(function (S, i) {
      var cnt = glossCount(S.t);
      h += '<div class="gsbox' + (S.on ? '' : ' off') + '"><div class="gshd"><button class="gsname" data-act="gsEdit" data-i="' + i + '"><b>' + esc(S.n || '이름 없음') + '</b><span>' + cnt + '개' + (glossLang(S) ? ', ' + (glossLang(S) === 'en' ? '영어' : '중국어') + ' 소설에만' : '') + '</span></button>' +
        '<button class="gtgb" data-act="gsTog" data-i="' + i + '" aria-label="' + esc(S.n) + (S.on ? ' 끄기' : ' 켜기') + '"><i class="gtg' + (S.on ? ' on' : '') + '"></i></button></div>';
      if (gOpen === i) h += '<div class="gsed"><input class="url gsn" value="' + esc(S.n || '') + '" placeholder="세트 이름" autocomplete="off">' +
        '<textarea class="gst" placeholder="太后=태후&#10;Empress Dowager=태후" spellcheck="false" autocapitalize="off">' + esc(S.t || '') + '</textarea>' +
        '<div class="gsbt"><button class="wide pri" data-act="gsSave" data-i="' + i + '">저장</button><button class="wide" data-act="gsCopy" data-i="' + i + '">' + I.copy + '복사</button><button class="wide' + (gDelAsk === i ? ' warn' : '') + '" data-act="gsDel" data-i="' + i + '">' + (gDelAsk === i ? '한 번 더 누르면 지워요' : '세트 지우기') + '</button></div></div>';
      h += '</div>';
    });
    h += '<button class="wide" data-act="gsNew">' + I.plus + '새 세트</button>';
    var st = pn.scrollTop; pn.innerHTML = h; pn.scrollTop = keep ? st : 0;
  }
  function itemOf(node) { for (var i = 0; i < chapters.length; i++) if (chapters[i].sec.contains(node)) return chapters[i]; return null; }
  function setPara(it, p, text) {
    setTr(p, text); p.classList.remove('tr'); void p.offsetWidth; p.classList.add('tr');
    if (it.v && p._idx != null) { it.v.lines[p._idx] = text; cachePut(it.ch.url, it.v, it.ch.id); }
    else (it.pendEd || (it.pendEd = [])).push({ p: p, text: text }); // 아직 번역 중인 화: 끝나고 저장할 때 반영
  }
  // 번역에 섞여 나온 설명·추론 같은 문단을 지움 (저장된 번역에서도 빠짐)
  function delParagraph(p) {
    var it = itemOf(p); if (!it || !it.v || p._idx == null) return false;
    var i = p._idx, v = it.v;
    v.lines.splice(i, 1);
    if (v.parts && v.parts.length) { var acc = 0; for (var g = 0; g < v.parts.length; g++) { acc += v.parts[g]; if (i < acc) { v.parts[g]--; break; } } }
    [].forEach.call(it.sec.querySelectorAll('p'), function (x) { if (x._idx != null && x._idx > i) x._idx--; });
    p.remove(); cachePut(it.ch.url, v, it.ch.id);
    return true;
  }
  // 예전 버전이 남긴 '〔번역 차단 — 원문〕 …' 문단: 원문 부분만 문장·구절로 쪼개 다시 번역해서 바꿔 넣음
  var BLKL = /^〔번역\s*차단[^〕]*〕\s*/;
  async function fixBlocked(it) {
    if (!it || !it.v || !it.v.lines || it._fixingBlk) return;
    var ps = [].filter.call(it.sec.querySelectorAll('p.tr'), function (p) { return p._idx != null && BLKL.test(it.v.lines[p._idx] || ''); });
    if (!ps.length) return;
    it._fixingBlk = true;
    for (var i = 0; i < ps.length; i++) {
      var p = ps[i], src = it.v.lines[p._idx].replace(BLKL, '');
      p.classList.add('busy');
      try { var out = (await fixHan(await translateLines([src], 1, 0.7, null, null, { wid: it.ch.id, learn: {} }), it.ch.id, { bud: { n: 2 } })).join(' ').trim(); if (out && out !== src) setPara(it, p, out); else if (!out) delParagraph(p); } catch (e) { }
      p.classList.remove('busy');
    }
    it._fixingBlk = false;
    toast('막혔던 문단 ' + ps.length + '개를 다시 번역했어요');
  }
  async function retrParagraph(p) {
    var it = itemOf(p); if (!it) return;
    if (BLKL.test(p.textContent)) { // 막혔던 문단은 교정 대신 쪼개서 번역
      p.classList.add('busy');
      try { var o0 = (await fixHan(await translateLines([p.textContent.replace(BLKL, '')], 1, 0.7, null, null, { wid: it.ch.id, learn: {} }), it.ch.id, { bud: { n: 2 } })).join(' '); (p._hist = p._hist || []).push(p.textContent); setPara(it, p, o0); toast('다시 번역했어요'); }
      catch (e) { toast('다시 번역하지 못했어요: ' + e.message.slice(0, 60)); }
      p.classList.remove('busy'); return;
    }
    var S = srcSet(it, p, await srcLinesOf(it));
    if (!S) { toast('원문을 다시 불러와야 해요. 화를 다시 연 뒤 해 주세요'); return; }
    var r = locate(S.lines, S.sib, p), cur = S.lines.slice(r.a, r.b).join('\n'), prev = S.lines[r.a - 1] || '', next = S.lines[r.b] || '';
    var C = cfg() || {}, win = [prev, cur, next].join('\n');
    var sys = '너는 ' + (langOf(cur) === 'en' ? '영어' : '중국어') + ' 웹소설 번역가다. [이 문단 원문]만 정확하고 자연스러운 한국어 소설 문체로 번역한다. [앞 원문]과 [뒤 원문]은 흐름을 알려 주려고 준 것이니 번역하지 않는다. [지금 번역]은 사용자가 어색하다고 다시 번역해 달라고 한 것이니, 같은 문장을 그대로 내지 말고 어색한 낱말과 어순을 고쳐 한국어 독자가 자연스럽게 읽히게 쓴다. 내용이 틀렸을 수도 있으니 원문을 기준으로 한다. 번역한 문단 하나만 출력하고 설명은 붙이지 않는다.' +
      (glossText(C, win) ? '\n\n다음 용어집을 반드시 따른다. 용어집의 번역어는 적힌 그대로 쓰고 줄이거나 잘라 쓰지 않는다. 번역어가 "가", "이"로 끝나도 그것은 조사가 아니라 낱말의 일부이니 조사는 그 뒤에 붙인다(예: 哀家=애가 → "애가는", "애가와 함께". "애와 함께"처럼 쓰지 않는다).\n' + glossText(C, win) : '') + (namesText(it.ch.id, win) ? '\n\n인물 이름 표기(반드시 이대로):\n' + namesText(it.ch.id, win) : '');
    var prompt = (prev ? '[앞 원문]\n' + prev + '\n\n' : '') + '[이 문단 원문]\n' + cur + (next ? '\n\n[뒤 원문]\n' + next : '') + '\n\n[지금 번역]\n' + p.textContent;
    var sibs = [].slice.call(it.sec.querySelectorAll('p.tr')), k = sibs.indexOf(p), near = [sibs[k - 1], sibs[k + 1]].filter(Boolean).map(function (x) { return x.textContent; });
    p.classList.add('busy');
    try {
      var out = '', how = '';
      try {
        out = scrubAll((await callApi(prompt, 0.7, sys, null, null, null, { n: 2 })).split(/\n+/)).join(' ');
        if (out && simKo(out, p.textContent) > 0.85) { // 거의 그대로 냈으면 한 번만 더, 표현을 바꾸라고
          var o2 = scrubAll((await callApi(prompt, 1, sys + '\n\n중요: 방금 [지금 번역]과 거의 같은 문장을 냈다. 원문 뜻은 지키되 낱말과 문장 구성을 바꿔 더 자연스럽게 다시 써라.', null, null, null, { n: 1 })).split(/\n+/)).join(' ');
          if (o2) out = o2;
          if (simKo(out, p.textContent) > 0.85) throw new Error('모델이 거의 같은 번역만 내요. \'원문 보고 용어 추가\'로 어색한 말의 번역을 정해 주세요');
        }
        if (!out) throw new Error('번역 결과 없음 (거절 문구만 나옴)');
      } catch (e1) { // 막히면(SAFETY 등) 이 문단의 원문만 골라 문장·구절로 쪼개 번역
        if (!blockedErr(e1)) throw e1;
        out = (await fixHan(await translateLines([cur.replace(/\n+/g, ' ')], 1, 0.7, null, null, { wid: it.ch.id, learn: {} }), it.ch.id, { bud: { n: 2 } })).join(' ').trim(); how = ' (막혀서 잘게 나눠 번역했어요)';
        if (!out) throw new Error('이 문단은 모델이 끝까지 번역을 막았어요');
      }
      // 원문 위치를 잘못 짚었으면 옆 문단과 같은 번역이 나옴: 똑같은 문단이 두 개 생기지 않게 바꾸지 않음
      if (near.some(function (t) { return simKo(out, t) > 0.55; })) throw new Error('옆 문단과 같은 내용이 나와서 바꾸지 않았어요');
      out = (await fixHan([out], it.ch.id, { bud: { n: 1 } }))[0] || out;
      (p._hist = p._hist || []).push(p.textContent);
      setPara(it, p, out); toast('다시 번역했어요' + how);
    } catch (e) { toast('다시 번역하지 못했어요: ' + e.message.slice(0, 60)); }
    p.classList.remove('busy');
  }
  // 두 한국어 문단이 얼마나 같은지 (글자 두 개씩 묶은 조각이 겹치는 비율, 0~1)
  function simKo(x, y) {
    function bg(t) { t = String(t || '').replace(/[\s\p{P}\p{S}]/gu, ''); var m = new Map(); for (var i = 0; i < t.length - 1; i++) { var g = t.substr(i, 2); m.set(g, (m.get(g) || 0) + 1); } return { m: m, n: Math.max(0, t.length - 1) }; }
    var A = bg(x), B = bg(y), c = 0; if (!A.n || !B.n) return 0;
    A.m.forEach(function (v, g) { c += Math.min(v, B.m.get(g) || 0); });
    return 2 * c / (A.n + B.n);
  }

  // 인물 이름 교정: 원문의 인명 한자 → 한국 한자음, 번역문에서 잘못 쓴 표기(중국어 발음 등)를 찾아 바꿈 (다시 번역하지 않고 글자만 교체)
  function replAll(t, map) { var n = 0; Object.keys(map).forEach(function (w) { var parts = t.split(w); if (parts.length > 1) { n += parts.length - 1; t = parts.join(map[w]); } }); return { t: t, n: n }; }
  async function fixNames(it, btn) {
    if (!it || !it.v) return;
    btn && (btn.disabled = true, btn.classList.add('busy')); toast('인물 이름을 확인하는 중');
    var known = namesText(it.ch.id);
    var srcL = (await srcLinesOf(it)) || []; // 저장된 번역으로만 연 화는 원문을 다시 받아 옴
    var isEn = langOf(srcL.slice(0, 40).join(' ')) === 'en';
    var sys = isEn ? '너는 영어 소설의 한국어 번역 교정가다. [원문]에 나오는 사람 이름을 모두 찾아 한글 표기를 정한다. ' +
      '서양 이름은 외래어 표기법대로 쓴다(예: Arthur→아서, Elizabeth→엘리자베스). 중국어 병음으로 적힌 이름은 원래 한자를 짐작해 한국 한자음으로 쓰고, 중국어 발음대로 음차하지 않는다(예: Mao Zedong→모택동, Cao Cao→조조, Zhen Huan→견환이지 마오쩌둥, 차오차오, 전환이 아니다). ' +
      '[번역]에 이미 한국 한자음으로 쓴 표기가 있으면 그 표기를 따른다. ' +
      '그리고 [번역]에서 그 사람이 다른 표기(중국어 발음 음차, 다른 음차, 오타, 영어 그대로 등)로 쓰인 곳을 찾는다. 번역문에 실제로 있는 잘못된 표기만 wrong에 넣는다. ' +
      '설명 없이 JSON 한 줄만 출력한다: {"names":[{"zh":"Mao Zedong","ko":"모택동","wrong":["마오쩌둥"]}]}' + (known ? '\n\n이미 정해 둔 표기(그대로 따른다):\n' + known : '')
      : '너는 중국어 소설의 한국어 번역 교정가다. [원문]에 나오는 사람 이름(성+이름, 이름, 호칭처럼 쓰인 이름)을 모두 찾아 한국 한자음 표기를 정한다(예: 吳秋英→오추영, 周家棟→주가동). ' +
      '그리고 [번역]에서 그 사람이 다른 표기(중국어 발음 음차, 잘못 읽은 한자음, 오타 등)로 쓰인 곳을 찾는다. 번역문에 실제로 있는 잘못된 표기만 wrong에 넣는다. ' +
      '설명 없이 JSON 한 줄만 출력한다: {"names":[{"zh":"吳秋英","ko":"오추영","wrong":["우추잉"]}]}' + (known ? '\n\n이미 정해 둔 표기(그대로 따른다):\n' + known : '');
    var prompt = '[원문]\n' + srcL.join('\n').slice(0, 14000) + '\n\n[번역]\n' + it.v.lines.join('\n').slice(0, 16000);
    try {
      var raw = await callApi(prompt, 0.1, sys, null, null, null, { n: 2 }), j;
      try { j = JSON.parse(raw.replace(/^[\s\S]*?(\{[\s\S]*\})[\s\S]*$/, '$1')); } catch (e) { throw new Error('답을 읽지 못했어요'); }
      var map = {}, learn = {}, pairs = [];
      (j.names || []).forEach(function (x) {
        if (!x || !x.zh || !x.ko) return; learn[x.zh] = x.ko;
        (x.wrong || []).forEach(function (w) { w = String(w).trim(); if (w.length >= 2 && w !== x.ko && !/\s/.test(w) && x.ko.indexOf(w) < 0) { map[w] = x.ko; pairs.push(w + '→' + x.ko); } });
      });
      saveNames(it.ch.id, learn, true);
      if (!pairs.length) { toast('고칠 이름이 없어요. 이름표는 저장했어요'); return; }
      // 지금 화 + 이 작품의 다른 번역된 화에도 같은 교체를 적용 (다시 번역 없이)
      var total = 0, IX = cIndex();
      Object.keys(IX).forEach(function (k) {
        if (IX[k].w !== it.ch.id) return; var v = cacheGet(k); if (!v || !v.lines) return;
        var ch = 0; v.lines = v.lines.map(function (l) { var r = replAll(l, map); ch += r.n; return r.t; }); var tr = replAll(v.title || '', map); v.title = tr.t;
        if (ch || tr.n) { cachePut(k, v, it.ch.id); total += ch; }
      });
      chapters.forEach(function (c) {
        if (c.ch.id !== it.ch.id || !c.v) return;
        var fresh = cacheGet(c.ch.url); if (fresh && fresh.lines) c.v = fresh;
        [].forEach.call(c.sec.querySelectorAll('p.tr'), function (p) { var r = replAll(p.textContent, map); if (r.n) setTr(p, r.t); });
        if (c.v.title) setTitle(c, c.v.title);
      });
      toast('이름 ' + pairs.length + '개 고쳤어요 (' + total + '곳): ' + pairs.slice(0, 3).join(', ') + (pairs.length > 3 ? ' …' : ''));
    } catch (e) { toast('인물 이름을 고치지 못했어요: ' + String(e.message).slice(0, 50)); }
    finally { btn && (btn.disabled = false, btn.classList.remove('busy')); }
  }
  // 작품별 인물 이름표 편집
  function openNames(id) {
    var N = namesOf(id); workId0 = id; pn.dataset.mode = 'names';
    var h = '<div class="grab"></div><div class="hd"><button class="bk" data-act="namesBack" data-id="' + esc(id) + '" aria-label="뒤로">' + I.back + '</button><h3>인물 이름</h3><button class="x" data-act="close" aria-label="닫기">' + I.x + '</button></div>' +
      '<p class="hint">한 줄에 하나씩 "원문 이름=한글"로 적어요. 번역할 때와 인물 이름 교정할 때 이 표기를 그대로 써요.</p>' +
      '<textarea class="namesin" rows="10" spellcheck="false" placeholder="吳秋英=오추영&#10;Mao Zedong=모택동">' + esc(Object.keys(N).map(function (k) { return k + '=' + N[k]; }).join('\n')) + '</textarea>' +
      '<button class="wide pri" data-act="namesSave" data-id="' + esc(id) + '">저장</button>';
    pn.innerHTML = h; pn.scrollTop = 0; showSheet();
  }

