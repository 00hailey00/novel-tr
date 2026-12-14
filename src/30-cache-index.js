  // ---- 번역 저장소: 화마다 따로 저장 (작품이 많아도 빠르게), 주소는 www·#… 차이를 무시 ----
  var CMAX = 3000;
  function ckey(u) { return String(u).replace(/#.*$/, '').replace(/^(https?:\/\/)www\./i, '$1'); }
  // 창(탭)마다 목록을 메모리에 들고 있으면, 예전 창이 저장할 때 다른 창에서 고친 내용을 덮어씀 → 저장 번호가 바뀌면 다시 읽음
  var cidx = null, cidxV = null;
  function cIndex() {
    var v = gget('cidxv', 0);
    if (cidx && v === cidxV) return cidx;
    cidxV = v;
    cidx = gget('cidx', null);
    if (!cidx) { // 예전 형식(한 덩어리)에서 옮기기
      cidx = {}; var old = gget('cache', null);
      if (old) { Object.keys(old).forEach(function (u) { var k = ckey(u); gset('c:' + k, old[u]); cidx[k] = { t: old[u].title, ts: Date.now() }; }); gdel('cache'); }
      cidxSave(cidx);
    }
    return cidx;
  }
  function cidxSave(I) { gset('cidx', I); cidxV = Date.now() + '.' + Math.random().toString(36).slice(2, 7); gset('cidxv', cidxV); cidx = I; }
  // 번역 본문은 압축해서 저장: Violentmonkey는 이 스크립트의 저장값 전부를 열리는 페이지마다 미리 실어 보내서, 작을수록 모든 사이트가 가벼움
  // (lz-string 1.5.0, MIT License, Copyright (c) 2013 pieroxy)
