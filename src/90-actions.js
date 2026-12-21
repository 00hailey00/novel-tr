  // ===================== 동작 =====================
  async function act(name, t) {
    buzz();
    if (name === 'tts') { if (tts.on) ttsStop(false); else { tts.on = true; app.classList.add('tts'); ttsBarSync(); } return; }
    if (name === 'ttsPlay') { if (tts.playing) ttsPause(); else ttsFrom(tts.cur && wrap.contains(tts.cur) ? tts.cur : null); return; } // 탭 안에서 바로 speak()
    if (name === 'ttsStop') { ttsStop(true); return; }
    if (name === 'ttsClose') { ttsStop(false); return; }
    if (name === 'ttsRate') { ttsRate(+t.dataset.v); return; }
    if (name === 'ttsSleep') {
      var sv = t.dataset.v;
      if (sv === 'c') { tts.sleepEdit = !tts.sleepEdit; ttsBarSync(); if (tts.sleepEdit) { var hi = ttsBar.querySelector('.tsh'); if (hi) hi.focus(); } return; }
      tts.sleepEdit = false; ttsSleepSet(sv === '' ? null : sv === 'end' ? 'end' : +sv);
      if (sv === 'end' && !tts.sleep) toast('읽는 화를 찾지 못했어요'); else if (sv) toast(sv === 'end' ? '이 화를 다 읽으면 멈춰요' : fmtMin(+sv) + ' 뒤에 멈춰요');
      ttsBarSync(); return;
    }
    if (name === 'ttsSleepGo') { // 직접 정한 시간으로 켜기
      var hh = parseInt((ttsBar.querySelector('.tsh') || {}).value, 10) || 0, mi = parseInt((ttsBar.querySelector('.tsm') || {}).value, 10) || 0, tot = Math.min(24 * 60, Math.max(0, hh * 60 + mi));
      if (tot < 1) { toast('1분 이상으로 정해 주세요'); return; }
      prefs.ttsSleepC = tot; savePrefs(); tts.sleepEdit = false; ttsSleepSet(tot, 'c'); toast(fmtMin(tot) + ' 뒤에 멈춰요'); ttsBarSync(); return;
    }
    if (name === 'ttsMore') { tts.more = !tts.more; ttsBarSync(); return; }
    if (name === 'ttsOpt') { var ok = t.dataset.k; prefs[ok] = prefs[ok] ? 0 : 1; savePrefs(); ttsBarSync(); if (ok === 'ttsWake') ttsWake(!!prefs.ttsWake); return; }
    if (name === 'fs') { toggleFs(); return; } // 탭한 그 순간에 바로 불러야 브라우저가 허락함 (기다림 없이)
    if (name === 'aa') { app.classList.contains('sheet') ? closeSheet() : openSheet(); return; }
    if (name === 'close') { closeSheet(); return; }
    if (name === 'lib') { renderLib(); return; }
    if (name === 'toc') { renderToc(); return; }
    if (name === 'pgClose') { closePage(); return; }
    if (name === 'libRestore') { restoreLib(true); return; }
    if (name === 'libEdit') { var on = !pg.classList.contains('edit'); pg.classList.toggle('edit', on); edBtn.textContent = on ? '완료' : '편집'; renderLibBody(); return; }
    if (name === 'export') { exportWork(t.dataset.id); return; }
    if (name === 'exportCur') { var ci2 = chapters[curIndex()] || lastItem(); if (ci2) exportWork(ci2.ch.id); return; }
    if (name === 'libDel') { // 서재에서 지우면 그 작품의 저장된 번역도 함께 지워서 저장 공간을 비움
      var L = libAll(), did = t.dataset.id; delete L[did]; gset('lib', L);
      var IX = cIndex(), nDel = 0; Object.keys(IX).forEach(function (k) { if (IX[k].w === did) { delete IX[k]; gdel('c:' + k); nDel++; } }); if (nDel) cidxSave(IX);
      tocReset(); closeSheet(); renderLibBody(); toast(nDel ? '서재에서 지웠어요 (번역 ' + nDel + '화도 지웠어요)' : '서재에서 지웠어요'); return;
    }
    if (name === 'libDelAsk') { // 실수 방지: 한 번 더 눌러야 지움
      if (t.classList.contains('sure')) { act('libDel', t); return; }
      t.classList.add('sure'); t.innerHTML = I.x + '한 번 더 누르면 지워요'; buzz(); return;
    }
    if (name === 'libTag') { libTag = t.dataset.tag || null; renderLibBody(); pgB.scrollTop = 0; return; }
    if (name === 'extraDel') { // 목차에 없는 화로 끼어든 번역 지우기 (두 번 눌러 확인)
      if (!t.classList.contains('sure')) { t.classList.add('sure'); t.style.color = '#c0563b'; toast('한 번 더 누르면 이 번역을 지워요'); return; }
      var IX2 = cIndex(), kx = ckey(t.dataset.u); if (IX2[kx]) { delete IX2[kx]; gdel('c:' + kx); cidxSave(IX2); }
      toast('지웠어요'); renderToc(); return;
    }
    if (name === 'mergePick') { openMerge(t.dataset.id); return; }
    if (name === 'mergeDo') { var nM = mergeWorks(t.dataset.from, t.dataset.to); closeSheet(); renderLibBody(); toast('합쳤어요' + (nM ? ' (번역 ' + nM + '화 옮김)' : '')); return; }
    if (name === 'workRenameEdit') { // 제목 옆 연필: 제목 자리가 그대로 입력칸이 됨 (엔터나 다른 곳 누르면 저장)
      var h3 = pn.querySelector('.hd.wk h3'), w5 = libAll()[workId0]; if (!h3 || !w5) return;
      h3.innerHTML = '<input class="namein" type="text" maxlength="60" enterkeyhint="done" placeholder="비우면 원래 제목">';
      var ni = h3.querySelector('input'), orig = bookName(w5); ni.value = orig; ni.focus(); try { ni.setSelectionRange(0, ni.value.length); } catch (e) { }
      ni.addEventListener('blur', function () { if (ni.isConnected && !ni._done) { ni._done = 1; if (ni.value.trim() !== orig) renameWork(workId0, ni); else openWork(workId0); } });
      return;
    }
    if (name === 'tagAdd') { addTag(t.dataset.id, pn.querySelector('.tagin')); return; }
    if (name === 'tagDel') { var L3 = libAll(), w3 = L3[t.dataset.id]; if (w3 && w3.tags) { w3.tags = w3.tags.filter(function (x) { return x !== t.dataset.tag; }); gset('lib', L3); renderLibBody(); openWork(t.dataset.id); } return; }
    if (name === 'open') { openChapter(t.dataset.u, pageMode === 'lib' ? 'lib' : 'toc'); return; }
    if (name === 'tocRefresh') { // 지금 화 페이지를 다시 읽어 그 페이지의 목차 링크로 (작품을 잘못 합쳐 다른 작품의 목차가 걸려 있어도 제자리로)
      tocReset(); pgB.innerHTML = '<div class="spin">목차 불러오는 중</div>';
      var tit = chapters[curIndex()] || lastItem();
      if (tit) { try { var fr = await prefetch(tit.ch.url, 0); if (fr && !fr.err && fr.toc) { tit.ch.toc = fr.toc; if (fr.book) tit.ch.book = fr.book; } } catch (e) { } }
      renderToc(); return;
    }
    if (name === 'tocCur' || name === 'tocTop' || name === 'tocEnd' || name === 'tocLastTr') {
      var trs = pgB.querySelectorAll('.row.tr');
      var r = name === 'tocTop' ? pgB.querySelector('.row') : name === 'tocEnd' ? pgB.querySelector('.row:last-of-type') : name === 'tocLastTr' ? trs[trs.length - 1] : (pgB.querySelector('.row.cur') || trs[trs.length - 1]);
      if (!r && name === 'tocLastTr') { toast('이 작품은 번역해 둔 화가 없어요'); return; }
      if (r) pgB.scrollTo({ top: r.offsetTop - pgB.clientHeight / 2, behavior: 'smooth' }); return;
    }
    if (name === 'theme') {
      var tk = t.dataset.v, TT = THEMES[tk]; if (!TT) return;
      if (TT.dark) prefs.nightT = tk; else prefs.dayT = tk;
      var mm = prefs.mode || 'a';
      // 자동에서 지금 시간대가 아닌 쪽을 고르면: 창이 열린 동안만 미리 보여 줌
      tmpTheme = mm === 'a' && !!TT.dark !== sysDark() ? tk : null;
      savePrefs(); applyPrefs(); syncThemeRow(); return;
    }
    if (name === 'tmode') { prefs.mode = t.dataset.v; tmpTheme = null; savePrefs(); applyPrefs(); syncThemeRow(); return; }
    if (name === 'themeUndo') { if (themeSnap) { prefs.mode = themeSnap[0]; prefs.dayT = themeSnap[1]; prefs.nightT = themeSnap[2]; tmpTheme = null; savePrefs(); applyPrefs(); syncThemeRow(); toast('처음 테마로 되돌렸어요'); } return; }
    if (name === 'font') { prefs.font = t.dataset.v; savePrefs(); applyPrefs(); [].forEach.call(pn.querySelectorAll('.frow'), function (r) { r.classList.toggle('sel', r.dataset.v === prefs.font); }); return; }
    if (name === 'fontOpen') { fontTab = null; openFonts(); return; }
    if (name === 'fontTab') { fontTab = t.dataset.v; openFonts(); return; }
    if (name === 'fontBack') { buildPanel(); pn.dataset.mode = 'set'; syncPanel(); return; }
    if (name === 'fontCustom') {
      var fv = (pn.querySelector('.fontin') || {}).value || ''; fv = fv.trim();
      if (!fv) { toast('글꼴 이름이나 주소를 써 주세요'); return; }
      prefs.fontCustom = fv; prefs.font = 'custom'; savePrefs(); applyPrefs(); openFonts(); toast('적용했어요. 글꼴이 안 바뀌면 이름이나 주소를 확인해 주세요'); return;
    }
    if (name === 'dlg') { prefs.dlg = +t.dataset.v; savePrefs(); applyPrefs(); syncPanel(); return; }
    if (name === 'just') { prefs.just = +t.dataset.v; savePrefs(); applyPrefs(); syncPanel(); return; }
    if (name === 'pre') { prefs.pre = +t.dataset.v; savePrefs(); applyPrefs(); syncPanel(); if (!prefs.pre) stopPre(); else kickPre(); return; }
    if (name === 'ind') { prefs.ind = prefs.ind ? 0 : 1; savePrefs(); applyPrefs(); syncPanel(); return; }
    if (name === 'autoNext') { prefs.auto = prefs.auto ? 0 : 1; savePrefs(); applyPrefs(); syncPanel(); return; }
    if (name === 'step') {
      var S = STEPS.filter(function (s) { return s[0] === t.dataset.v; })[0];
      var x = Math.round((prefs[S[0]] + S[2] * +t.dataset.d) * 100) / 100;
      prefs[S[0]] = Math.min(S[4], Math.max(S[3], x)); savePrefs(); applyPrefs(); syncPanel(); return;
    }
    if (name === 'reset') { var D0 = fill({ v: 2 }); Object.keys(prefs).forEach(function (k) { if (!(k in D0)) delete prefs[k]; }); Object.assign(prefs, D0); savePrefs(); applyPrefs(); toast('보기 설정을 초기화했어요'); return; }
    if (name === 'api') { closeSheet(); window.open(SETTINGS_URL, 'nvtrSettings'); return; }
    if (name === 'paraRetr') { var hp = holdP; closeSheet(); retrParagraph(hp); return; }
    if (name === 'gloss') { gOpen = -1; gDelAsk = -1; openGloss(); if (!app.classList.contains('sheet')) showSheet(); return; }
    if (name === 'gsCopy') {
      var cpT = (pn.querySelector('.gst') || {}).value || '';
      try { await navigator.clipboard.writeText(cpT); toast('세트 내용을 복사했어요'); } catch (e) { var gta = pn.querySelector('.gst'); if (gta) { gta.focus(); gta.select(); } toast('복사하지 못했어요. 글을 길게 눌러 복사해 주세요'); }
      return;
    }
    if (name === 'gsTog' || name === 'gsEdit' || name === 'gsSave' || name === 'gsDel' || name === 'gsNew') {
      var GC = cfg() || {}, GS = glossSets(GC).map(function (x) { return { n: x.n, on: x.on, t: x.t }; }), gi = +t.dataset.i;
      if (name === 'gsTog') { GS[gi].on = GS[gi].on ? 0 : 1; glossSave(GC, GS); toast(GS[gi].n + ' 세트를 ' + (GS[gi].on ? '켰어요' : '껐어요')); }
      else if (name === 'gsEdit') { gOpen = gOpen === gi ? -1 : gi; gDelAsk = -1; }
      else if (name === 'gsSave') {
        GS[gi].n = (pn.querySelector('.gsn').value || '').trim() || GS[gi].n || '이름 없음';
        GS[gi].t = glossRows(pn.querySelector('.gst').value).join('\n');
        glossSave(GC, GS); gOpen = -1; toast('저장했어요');
      }
      else if (name === 'gsDel') {
        if (gDelAsk !== gi) gDelAsk = gi;
        else { var dn = GS[gi].n; GS.splice(gi, 1); glossSave(GC, GS); gOpen = -1; gDelAsk = -1; if (prefs.gsel >= GS.length) { prefs.gsel = 0; savePrefs(); } toast(dn + ' 세트를 지웠어요'); }
      }
      else if (name === 'gsNew') { GS.push({ n: '새 세트', on: 1, t: '' }); glossSave(GC, GS); gOpen = GS.length - 1; gDelAsk = -1; }
      openGloss(true);
      if (name === 'gsNew') { var ni2 = pn.querySelector('.gsn'); if (ni2) { ni2.focus(); ni2.select(); } }
      return;
    }
    if (name === 'glSet') {
      [].forEach.call(pn.querySelectorAll('[data-act=glSet]'), function (x) { x.classList.toggle('on', x === t); });
      var nn = pn.querySelector('.glnew'); if (nn) nn.hidden = t.dataset.v !== '-1';
      if (t.dataset.v === '-1' && nn) nn.focus();
      return;
    }
    if (name === 'srcOpen') { var sp = holdP; if (sp) openSrc(sp); return; }
    if (name === 'srcTok') {
      if (!srcSel) return; var ti = +t.dataset.i;
      if (srcSel.a < 0 || srcSel.a !== srcSel.b) { srcSel.a = srcSel.b = ti; } else srcSel.b = ti; // 처음 누른 곳이 시작, 두 번째가 끝 (세 번째는 새로 시작)
      srcPaint(); return;
    }
    if (name === 'glAdd') {
      var gsv = (pn.querySelector('.glsrc') || {}).value || '', gkv = (pn.querySelector('.glko') || {}).value || '';
      gsv = gsv.trim(); gkv = gkv.trim();
      if (!gsv || !gkv) { toast(gsv ? '어떻게 번역할지 적어 주세요' : '원문에서 말을 골라 주세요'); return; }
      var selB = pn.querySelector('[data-act=glSet].on'), gsi = selB ? +selB.dataset.v : (glossSets(cfg() || {}).length ? 0 : -1);
      var gnn = ((pn.querySelector('.glnew') || {}).value || '').trim();
      var res = glossAdd(gsv, gkv, gsi, gnn);
      var rp = srcSel && srcSel.p;
      pn.innerHTML = '<div class="grab"></div><div class="hd"><h3>번역 지침에 추가했어요</h3><button class="x" data-act="close" aria-label="닫기">' + I.x + '</button></div>' +
        '<div class="quote">' + esc(gsv) + ' = ' + esc(gkv) + '</div><p class="hint">' + esc(res.name) + ' 세트에 넣었어요' + (res.wasOff ? '. 꺼져 있던 세트라 켰어요' : '') + '. 다음 번역부터 이대로 옮겨요. 보기 메뉴의 용어집에서 고치거나 끌 수 있어요.</p>' +
        (rp ? '<button class="wide pri" data-act="srcRetr">' + I.redo + '이 문단 지금 다시 번역</button>' : '') + '<button class="wide" data-act="close">닫기</button>';
      return;
    }
    if (name === 'srcRetr') { var rp2 = srcSel && srcSel.p; closeSheet(); if (rp2) retrParagraph(rp2); return; }
    if (name === 'paraDelAsk') { // 실수 방지: 한 번 더 눌러야 지움
      if (t.classList.contains('sure')) { var dp = holdP; holdP = null; closeSheet(); if (dp && delParagraph(dp)) toast('문단을 지웠어요'); return; }
      t.classList.add('sure'); t.innerHTML = I.x + '한 번 더 누르면 지워요'; buzz(); return;
    }
    if (name === 'paraUndo') { var up = holdP, uit = itemOf(up); closeSheet(); if (up && up._hist && up._hist.length) { setPara(uit, up, up._hist.pop()); toast('되돌렸어요'); } return; }
    if (name === 'paraCopy') {
      var txt = holdP ? holdP.textContent : ''; closeSheet();
      try { await navigator.clipboard.writeText(txt); toast('복사했어요'); } catch (e) { toast('복사하지 못했어요'); } return;
    }
    if (name === 'resume') { restartTranslate(t._item); toast('멈춘 부분부터 다시 번역할게요'); return; }
    if (name === 'retry') {
      var ri = t._item;
      if (ri.empty || /비어 있어요/.test(ri.sec.textContent)) { act('refetch', t); return; }
      toast('다시 번역할게요'); restartTranslate(ri); return;
    }
    if (name === 'refetch') {
      var fi = t._item; toast('페이지를 다시 불러오는 중');
      delete pending[fi.ch.url];
      var nf = await prefetch(fi.ch.url, null);
      if (nf.err) { toast(nf.err.message.slice(0, 50)); return; }
      show(nf, chapters.indexOf(fi) >= 0 ? fi : null); return;
    }
    if (name === 'skipNext') { // 본문 없는 화를 건너뛰고 다음 화로
      var si = t._item; si.skipped = true; t.disabled = true;
      var sn = await appendNext(); if (sn) scrollToItem(sn); return;
    }
    if (name === 'openReal') { // 이 탭에서 원본 페이지를 직접 열고(사이트 스크립트·인증 통과) 거기서 다시 번역
      location.href = String(t.dataset.u).split('#')[0] + '#nvtr' + Date.now(); return;
    }
    if (name === 'cfPass') { // 목차 페이지를 새 탭으로 열어 사람인지 확인을 통과하게 함. 돌아오면 목차를 다시 불러옴
      cfWait = true; var cw = window.open(String(t.dataset.u).split('#')[0], '_blank'); if (cw) { try { cw.opener = null; } catch (e) { } }
      return;
    }
    if (name === 'openSrc') { // 이 화의 원본 페이지를 새 탭에서 그대로 (읽던 번역 화면은 그대로 둠)
      var sw = window.open(String(t.dataset.u).split('#')[0], '_blank'); // 'noopener'를 주면 항상 null이 돌아와 막힘과 구분이 안 됨
      if (sw) { try { sw.opener = null; } catch (e) { } } else location.href = String(t.dataset.u).split('#')[0]; // 새 탭이 막히면 이 탭에서
      return;
    }
    if (name === 'openPlain') { // 번역 화면 없이 원본 페이지 그대로 (거기 있는 다음 화 버튼을 누른 뒤 '번역'으로 다시 들어오면 됨)
      location.href = String(t.dataset.u).split('#')[0]; return;
    }
    if (name === 'search') { openSearch(); return; }
    if (name === 'sres') { openChapter(t.dataset.u, 'search', +t.dataset.i); return; }
    if (name === 'card') { var cp = holdP; if (cp) openCard(cp); return; }
    if (name === 'cardD') { prefs.cardD = t.dataset.v; savePrefs(); drawCard(); return; }
    if (name === 'cardAdd') { if (card) { if (+t.dataset.d < 0) card.a = Math.max(0, card.a - 1); else card.b = Math.min(card.ps.length - 1, card.b + 1); drawCard(); } return; }
    if (name === 'cardOne') { if (card) { var ci0 = card.ps.indexOf(holdP); card.a = card.b = ci0 < 0 ? card.a : ci0; drawCard(); } return; }
    if (name === 'cardSave' || name === 'cardShare') { if (card) saveCard(name === 'cardShare'); return; }
    if (name === 'subFind') { t.disabled = true; findSubtitles(); return; }
    if (name === 'fixNames') { fixNames(t._item, t); return; }
    if (name === 'namesOpen') { openNames(t.dataset.id); return; }
    if (name === 'namesBack') { openWork(t.dataset.id); return; }
    if (name === 'namesSave') {
      var nta = pn.querySelector('.namesin'), L5 = libAll(), wn = L5[t.dataset.id]; if (!wn) return;
      var nm = {}; String(nta.value).split(/\n/).forEach(function (l) { var m = l.split(/[=＝]/); if (m.length === 2 && m[0].trim() && m[1].trim()) nm[m[0].trim()] = m[1].trim(); });
      wn.names = nm; gset('lib', L5); toast('인물 이름 ' + Object.keys(nm).length + '개를 저장했어요'); openWork(t.dataset.id); return;
    }
    if (name === 'retrans') {
      var rit = t._item || chapters[curIndex()];
      if (!rit) return;
      if (!rit.done && !rit.failed) { closeSheet(); restartTranslate(rit); toast('멈춘 부분부터 다시 번역할게요'); return; }
      closeSheet(); cacheDel(rit.ch.url); delete pending[rit.ch.url];
      var ridx = chapters.indexOf(rit);
      rit.ch.retrans = (rit.ch.retrans || 0) + 1;
      // 원본을 다시 읽어 옴: 예전에 읽은 내용엔 '다음 페이지' 정보가 없을 수 있음 (못 읽으면 있던 걸로)
      var fresh = await prefetch(rit.ch.url, 0); if (fresh && !fresh.err && fresh.lines && fresh.lines.length) { fresh.retrans = rit.ch.retrans; rit.ch = fresh; }
      if (chapters.indexOf(rit) < 0) return;
      show(rit.ch, rit);
      if (chapters[ridx]) scrollToItem(chapters[ridx]);
      toast('이 화를 다시 번역하고 있어요');
      return;
    }
    if (name === 'pick') { openPicker(t.dataset.k, t.dataset.last ? lastItem() : (chapters[curIndex()] || lastItem())); return; }
    if (name === 'pickLink') {
      var k = t.dataset.k, c = pickItem.ch.links[+t.dataset.i];
      learn(k, c.t, pickItem.ch.url); pickItem.ch[k] = c.u; closeSheet();
      if (k === 'next') { pickItem.isLast = false; pickItem.forceNext = true; pickItem.nextP = null; pickItem.nextErr = null; toast('기억했어요. 다음 화를 불러올게요'); var nx2 = await appendNext(); if (nx2) scrollToItem(nx2); }
      else if (k === 'toc') { var Ltoc = libAll(); if (Ltoc[pickItem.ch.id]) { Ltoc[pickItem.ch.id].toc = c.u; gset('lib', Ltoc); } toast('기억했어요'); renderToc(); }
      else { toast('기억했어요. 이전 화를 불러올게요'); act('prev', t); }
      return;
    }
    if (name === 'pickUrl') {
      var inp = pn.querySelector('.url'), uu = (inp && inp.value || '').trim(), kk = t.dataset.k;
      try { uu = new URL(uu, pickItem.ch.url).href; } catch (e) { uu = ''; }
      if (!/^https?:/.test(uu)) { toast('주소를 확인해 주세요'); return; }
      pickItem.ch[kk] = uu; pickItem.ch.guessed = 0; closeSheet();
      if (kk === 'next') { recordPattern(pickItem.ch.url, uu); pickItem.isLast = false; pickItem.forceNext = true; pickItem.nextP = null; pickItem.nextErr = null; var n2 = await appendNext(); if (n2) scrollToItem(n2); }
      else if (kk === 'toc') { var L4 = libAll(); if (L4[pickItem.ch.id]) { L4[pickItem.ch.id].toc = uu; gset('lib', L4); } renderToc(); }
      else act('prev', t);
      return;
    }
    if (name === 'nextRetry') {
      var LR = lastItem(); LR.nextP = null;
      if (LR.isLast) { // 지금 화 페이지를 다시 읽어 새로 생긴 다음 화 링크가 있는지 확인
        LR.isLast = false; toast('새 화가 있는지 확인하는 중');
        try { var c2 = chapterFull(await getDoc(LR.ch.url), LR.ch.url); if (c2.next) LR.ch.next = c2.next; } catch (e) { }
      }
      appendNext(); return;
    }
    if (name === 'next') {
      setUI(false);
      var i = curIndex();
      if (chapters[i + 1]) { scrollToItem(chapters[i + 1]); return; }
      var Lt = lastItem();
      if (!Lt.done && !Lt.skipped) { toast(Lt.failed ? '이번 화 번역이 실패했어요. 다시 시도를 눌러 주세요' : '이번 화를 아직 번역하고 있어요'); return; }
      if ((Lt.isLast || !Lt.ch.next) && !Lt._tocTried) { toast('목차에서 다음 화를 찾는 중'); var n0 = await appendNext(); if (n0) { scrollToItem(n0); return; } }
      if (Lt.isLast) { toast('마지막 화까지 읽었어요'); return; }
      if (!Lt.ch.next) { openPicker('next', Lt); return; }
      var n = await appendNext();
      if (n) scrollToItem(n);
      return;
    }
    if (name === 'prev') {
      setUI(false);
      var j = curIndex();
      if (chapters[j - 1]) { scrollToItem(chapters[j - 1]); return; }
      var C0 = chapters[j];
      if (!C0) return;
      if (!C0.ch.prev) { openPicker('prev', C0); return; }
      openChapter(C0.ch.prev, 'prev'); return;
    }
  }

