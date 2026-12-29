  function cfg() { return gget('cfg', null); }
  // 설정의 일부만 고쳐 저장: 번역하는 동안 다른 창(설정 페이지, 용어 추가)에서 바뀐 내용을 옛 값으로 덮지 않게 늘 새로 읽어서
  function cfgPatch(o) { var C = cfg() || {}; Object.assign(C, o); gset('cfg', C); return C; }
  // 작품별 인물 이름표: { 한자: 한글 } — 번역할 때 지시문에 넣어 같은 이름을 늘 같은 표기로
