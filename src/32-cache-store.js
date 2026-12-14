  function cenc(v) { // { title, lines, parts } → { title, parts, z }
    var o = { title: v.title, z: LZS.compressToUTF16(JSON.stringify(v.lines || [])) };
    if (v.parts) o.parts = v.parts;
    return o;
  }
  function cdec(o) {
    if (!o || o.lines || o.z == null) return o; // 예전 형식(압축 안 함)은 그대로
    var L = null; try { L = JSON.parse(LZS.decompressFromUTF16(o.z)); } catch (e) { }
    var v = { title: o.title, lines: L || [] }; if (o.parts) v.parts = o.parts;
    return v;
  }
  function cread(k) { return cdec(gget('c:' + k, null)); }
  function cacheGet(u) { var k = ckey(u); return cIndex()[k] ? cread(k) : null; }
  // 예전 버전이 광고 문구나 '본문 없음' 안내를 번역해 저장한 화: 저장된 번역으로 치지 않음(열면 다시 번역)
  var BADV = /USD|VIP|광고|로그인|결제|회원\s*가입|본문이 없|章[節节]內容缺失|章节内容缺失|내용이 (없|누락)|존재하지 않|로딩\s*중|불러오는\s*중|載入中|加载中|加載中/;
  function isBadV(v) {
    if (!v || !v.lines || !v.lines.length) return true;
    var all = v.lines.join('');
    return all.length < 700 && BADV.test(all);
  }
  function cacheDel(u) { var k = ckey(u), I = cIndex(); delete I[k]; gdel('c:' + k); cidxSave(I); }
  function cachePut(u, v, wid) {
    var k = ckey(u), I = cIndex();
    if (badTitle(v.title)) { var tl = String(v.title).split('[제목]').pop().trim(); v.title = !badTitle(tl) && tl ? tl : ''; } // 거절 문구가 제목으로 들어가는 것 막기
    gset('c:' + k, cenc(v)); I[k] = { t: v.title, ts: Date.now(), w: wid || (I[k] && I[k].w), b: isBadV(v) ? 1 : 0 };
    var ks = Object.keys(I);
    if (ks.length > CMAX) {
      ks.sort(function (a, b) { return I[a].ts - I[b].ts; }).slice(0, ks.length - CMAX).forEach(function (x) { delete I[x]; gdel('c:' + x); });
    }
    cidxSave(I);
  }
  function cacheHas(u) { return cIndex()[ckey(u)]; }
  // 목록에 '잘못 저장된 번역' 표시가 없는 예전 기록은 한 번만 본문을 읽어 표시를 붙임 (다음부터는 목록만 보고 앎)
  var badDirty = false;
  function idxBad(k) { var e = cIndex()[k]; if (!e) return true; if (e.b == null) { e.b = isBadV(cread(k)) ? 1 : 0; badDirty = true; } return !!e.b; }
  function idxFlush() { if (badDirty) { badDirty = false; cidxSave(cIndex()); } }
  // 예전 형식(압축 안 한) 번역을 쉬는 틈에 조금씩 압축해 다시 저장
  function packOld() {
    var I = cIndex(), ks = Object.keys(I), i = 0;
    (function step() {
      var t0 = Date.now(), n = 0;
      while (i < ks.length && Date.now() - t0 < 30) { var k = ks[i++], o = gget('c:' + k, null); if (o && o.lines) { gset('c:' + k, cenc(o)); n++; } }
      if (i < ks.length) setTimeout(step, n ? 400 : 0);
    })();
  }
