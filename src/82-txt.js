  // ===================== 작품별 TXT 저장 =====================
  function saveFile(name, text) {
    var blob = new Blob(['\ufeff' + text], { type: 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = name; a.style.display = 'none';
    a.__nvKeep = 1; document.documentElement.appendChild(a); a.click();
    setTimeout(function () { a.remove(); URL.revokeObjectURL(url); }, 10000);
  }
  async function exportWork(wid) {
    var w = libAll()[wid] || {}, IX = cIndex(), keys = [], seen = {};
    toast('번역된 화를 모으는 중');
    // ① 목차 순서대로 ② 목차에 없는(또는 목차를 못 찾은) 화는 화 번호 순으로 뒤에
    if (w.toc) {
      var list = tocMem[w.toc];
      if (!list) { try { list = await loadToc(w.toc, (w.last && w.last.url) || w.toc); tocMem[w.toc] = list; } catch (e) { list = []; } }
      list.forEach(function (c) { var k = ckey(c.u); if (IX[k] && !seen[k]) { keys.push(k); seen[k] = 1; } });
    }
    var read = w.read || {};
    var extra = Object.keys(IX).filter(function (k) { return !seen[k] && (IX[k].w === wid || read[k]); })
      .sort(function (a, b) { return ((chNum(IX[a].t) || 0) - (chNum(IX[b].t) || 0)) || (IX[a].ts - IX[b].ts); });
    keys = keys.concat(extra);
    if (!keys.length) { toast('이 작품은 저장된 번역이 없어요'); return; }
    var name = bookName(w), out = [name];
    if (w.book && w.book !== name) out.push(w.book);
    out.push('번역된 ' + keys.length + '화 (' + new Date().toLocaleDateString() + ')', '');
    keys.forEach(function (k) {
      var v = cread(k); if (!v || !v.lines) return;
      v = { title: applyRep(v.title), lines: v.lines.map(applyRep) };
      out.push('', '━━━━━━━━━━', v.title, '', v.lines.join('\n\n'), '');
    });
    saveFile(name.replace(/[\\\/:*?"<>|]+/g, '_').slice(0, 60) + '.txt', out.join('\n'));
    toast(keys.length + '화를 TXT로 저장했어요');
  }
  var pageMode = '';
  function openPage(mode, title) { pageMode = mode; pgT.textContent = title; pg.classList.remove('edit'); edBtn.style.display = mode === 'lib' ? 'none' : ''; edBtn.textContent = 'TXT 저장'; edBtn.dataset.act = 'exportCur'; dropLayer('ui'); dropLayer('sheet'); app.classList.add('page'); pushLayer('page'); }
  function closePage() { dropLayer('page'); }
  function renderLib() { openPage('lib', '내 서재'); renderLibBody(); }
  // 태그: 작품 제목 아래 작은 타원. 색은 표지와 같은 네 가지 중 태그 글자로 정해짐
  function tagHtml(t, del, id) {
    var c = COV_C[coverHash('tag:' + t) % COV_C.length];
    return '<span class="tag" style="background:color-mix(in srgb, ' + c + ' 22%, var(--card));color:color-mix(in srgb, ' + c + ' 40%, var(--fg))"' +
      (del ? ' data-act="tagDel" data-id="' + esc(id) + '" data-tag="' + esc(t) + '"' : '') + '>' + esc(t) + (del ? '<b>×</b>' : '') + '</span>';
  }
  var libTag = null;
  function tileHtml(w) {
    return '<button class="tile" data-act="open" data-id="' + esc(w.id) + '" data-u="' + esc(w.last.url) + '">' + coverHtml(w.id) +
      '<b>' + esc(bookName(w)) + '</b>' + tagsHtml(w) + '<span>' + esc(w.last.title) + '</span><span>' + relTime(w.ts) + '</span></button>';
  }
  function tagsHtml(w) { return w.tags && w.tags.length ? '<div class="tags">' + w.tags.map(function (t) { return tagHtml(t); }).join('') + '</div>' : ''; }
  // 표지를 길게 누르면: TXT 저장 · 태그 · 서재에서 지우기
  var workId0 = null;
  function openWork(id) {
    var w = libAll()[id]; if (!w) return;
    workId0 = id; pn.dataset.mode = 'work'; gset('lpSeen', 1);
    var h = '<div class="grab"></div><div class="hd wk">' + coverHtml(id, 'width:44px') + '<h3 class="wt"><span>' + esc(bookName(w)) + '</span><button class="pen" data-act="workRenameEdit" aria-label="이름 고치기">' + I.pen + '</button></h3><button class="x" data-act="close" aria-label="닫기">' + I.x + '</button></div>' +
      '<div class="tagbox">' + ((w.tags || []).map(function (t) { return tagHtml(t, true, id); }).join('') || '<span class="hint" style="margin:0">태그가 없어요</span>') + '</div>' +
      '<div class="urlrow"><input class="url tagin" type="text" maxlength="12" placeholder="태그 이름 (예: 완결, 회귀, 재밌음)"><button class="go" data-act="tagAdd" data-id="' + esc(id) + '">추가</button></div>' +
      '<button class="wide" data-act="namesOpen" data-id="' + esc(id) + '">' + I.user + '인물 이름 ' + Object.keys(w.names || {}).length + '개</button>' +
      '<button class="wide" data-act="export" data-id="' + esc(id) + '">' + I.dl + '번역된 화 TXT로 저장</button>' +
      (Object.keys(libAll()).filter(function (k) { return k !== '__v2' && k !== id && libAll()[k] && libAll()[k].last; }).length ? '<button class="wide" data-act="mergePick" data-id="' + esc(id) + '">' + I.toc + '같은 작품과 합치기</button>' : '') +
      '<button class="wide danger" data-act="libDelAsk" data-id="' + esc(id) + '">' + I.x + '서재에서 지우기 (번역도 함께)</button>';
    pn.innerHTML = h; pn.scrollTop = 0; showSheet();
  }
  // 같은 작품이 서재에 여러 칸으로 들어간 경우: 이 칸을 고른 칸에 합침 (번역·읽은 화·이름표·태그를 옮기고 이 칸은 없앰)
  function openMerge(id) {
    var L = libAll(), w = L[id]; if (!w) return;
    var host = w.last ? hostOf(w.last.url) : '', nm = bookName(w);
    var ks = Object.keys(L).filter(function (k) { return k !== '__v2' && k !== id && L[k] && L[k].last; });
    ks.sort(function (a, b) { // 같은 사이트, 비슷한 이름, 최근 순
      function sc(k) { var x = L[k]; return (x.last && hostOf(x.last.url) === host ? 2 : 0) + (x.toc && x.toc === w.toc ? 2 : 0) + (bookName(x) === nm ? 1 : 0); }
      return sc(b) - sc(a) || (L[b].ts || 0) - (L[a].ts || 0);
    });
    pn.dataset.mode = 'merge';
    pn.innerHTML = '<div class="grab"></div><div class="hd"><h3>어느 작품에 합칠까요?</h3><button class="x" data-act="close" aria-label="닫기">' + I.x + '</button></div>' +
      '<p class="hint" style="margin:0 0 10px">"' + esc(nm) + '"의 번역과 읽은 기록이 고른 작품으로 옮겨지고, 이 칸은 서재에서 빠져요.</p>' +
      ks.map(function (k) { var x = L[k]; return '<button class="wide" style="justify-content:flex-start;text-align:left" data-act="mergeDo" data-from="' + esc(id) + '" data-to="' + esc(k) + '">' + esc(bookName(x)) + '<span style="margin-left:auto;font-size:12px;color:var(--mut)">' + esc(x.last ? hostOf(x.last.url) : '') + '</span></button>'; }).join('');
    pn.scrollTop = 0; showSheet();
  }
  function mergeWorks(from, to) {
    var L = libAll(), a = L[from], b = L[to]; if (!a || !b || from === to) return 0;
    b.read = Object.assign({}, a.read || {}, b.read || {});
    b.names = Object.assign({}, a.names || {}, b.names || {});
    b.tags = (b.tags || []).concat((a.tags || []).filter(function (t) { return (b.tags || []).indexOf(t) < 0; }));
    if ((a.ts || 0) > (b.ts || 0)) { b.last = a.last; b.ts = a.ts; }
    b.toc = b.toc || a.toc;
    delete L[from]; gset('lib', L);
    var IX = cIndex(), n = 0; Object.keys(IX).forEach(function (k) { if (IX[k].w === from) { IX[k].w = to; n++; } }); if (n) cidxSave(IX);
    var A = gget('walias', {}) || {}; A[from] = to; Object.keys(A).forEach(function (k) { if (A[k] === from) A[k] = to; }); delete A[to]; gset('walias', A);
    chapters.forEach(function (c) { if (c.ch.id === from) c.ch.id = to; });
    tocMem = {};
    return n;
  }
  // 작품 이름 바꾸기: 비우고 바꾸면 원래 제목을 다시 번역해서 씀
  function renameWork(id, inp) {
    var v = (inp && inp.value || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    var L = libAll(), w = L[id]; if (!w) return;
    if (v) w.bookKo = v; else delete w.bookKo;
    gset('lib', L); renderLibBody(); openWork(id);
    var cur = chapters[curIndex()] || lastItem(); if (cur && cur.ch.id === id && v) topB.textContent = v;
    toast(v ? '이름을 바꿨어요' : '원래 제목을 다시 번역해서 쓸게요');
  }
  function addTag(id, inp) {
    var v = (inp && inp.value || '').replace(/\s+/g, ' ').trim().slice(0, 12); if (!v) { inp && inp.focus(); return; }
    var L = libAll(), w = L[id]; if (!w) return;
    w.tags = w.tags || []; if (w.tags.indexOf(v) < 0) w.tags.push(v);
    gset('lib', L); renderLibBody(); openWork(id);
  }
  function renderLibBody() {
    var LA = libAll(), ws = Object.keys(LA).filter(function (k) { return k !== '__v2' && LA[k] && LA[k].last; }).map(function (k) { return LA[k]; }).sort(function (a, b) { return b.ts - a.ts; });
    if (!ws.length) { pgB.innerHTML = '<div class="empty">아직 읽은 작품이 없어요.<br>소설 페이지에서 번역 버튼을 누르면 여기에 쌓여요.</div><button class="btn" style="display:flex;margin:0 auto" data-act="libRestore">번역 기록에서 서재 다시 만들기</button>'; return; }
    // 태그로 골라 보기: 서재 위 칩 (태그가 하나라도 있을 때만)
    var cnt = {}; ws.forEach(function (w) { (w.tags || []).forEach(function (t) { cnt[t] = (cnt[t] || 0) + 1; }); });
    var tl = Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a] || a.localeCompare(b); });
    if (libTag && !cnt[libTag]) libTag = null;
    var h = '';
    if (tl.length) h += '<div class="tagbar"><button class="chip' + (libTag ? '' : ' on') + '" data-act="libTag" data-tag="">전체</button>' +
      tl.map(function (t) { var c = COV_C[coverHash('tag:' + t) % COV_C.length]; return '<button class="chip' + (libTag === t ? ' on' : '') + '" style="--tc:' + c + '" data-act="libTag" data-tag="' + esc(t) + '">' + esc(t) + '<small>' + cnt[t] + '</small></button>'; }).join('') + '</div>';
    if (libTag) {
      h += '<div class="grid">' + ws.filter(function (w) { return (w.tags || []).indexOf(libTag) >= 0; }).map(tileHtml).join('') + '</div>';
      pgB.innerHTML = h; return;
    }
    var w0 = ws[0];
    if (!gget('lpSeen', 0)) h += '<p class="lphint">표지를 길게 누르면 TXT 저장, 태그, 지우기를 할 수 있어요</p>';
    h += '<button class="cont" data-act="open" data-id="' + esc(w0.id) + '" data-u="' + esc(w0.last.url) + '">' + coverHtml(w0.id) +
      '<div class="ci"><small>이어 읽기</small><b>' + esc(bookName(w0)) + '</b><span>' + esc(w0.last.title) + ' (' + relTime(w0.ts) + ')' + '</span>' + tagsHtml(w0) + '</div>' + I.next + '</button>';
    if (ws.length > 1) {
      h += '<div class="grid">';
      ws.slice(1).forEach(function (w) { h += tileHtml(w); });
      h += '</div>';
    }
    h += '<button class="btn" style="display:flex;margin:34px auto 0;font-size:13px;min-height:44px;color:var(--mut)" data-act="libRestore">번역 기록에서 서재 다시 만들기</button>';
    pgB.innerHTML = h; pgB.scrollTop = 0;
  }

