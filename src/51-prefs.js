  // ===================== 보기 설정 =====================
  // 테마: 낮(밝은) / 밤(어두운). VS Code 등에서 인기 있는 색 조합을 소설 읽기에 맞게 글씨 밝기를 낮춰 다듬음
  var THEMES = {
    light: { n: '밝게', bg: '#fbfbfa', fg: '#1f2023', mut: '#8b8d93', card: '#ffffff', bd: '#e6e6e3', ac: '#3b6fe0' },
    paper: { n: '종이', bg: '#f5efe2', fg: '#3d342a', mut: '#9a8d78', card: '#fbf7ee', bd: '#e2d8c3', ac: '#a35a2c', hh: 205 },
    green: { n: '연두', bg: '#e6eedb', fg: '#26301f', mut: '#7c8a6c', card: '#eff5e7', bd: '#ccd9ba', ac: '#3b7a3a', hh: 265 },
    sepia: { n: '세피아', bg: '#f1e7d0', fg: '#4a3b2a', mut: '#9c8a6e', card: '#f7efdc', bd: '#e0d2b4', ac: '#8a5a2b', hh: 205 },
    solar: { n: '솔라라이즈드', bg: '#fdf6e3', fg: '#586e75', mut: '#93a1a1', card: '#fffbef', bd: '#eee8d5', ac: '#268bd2' },
    github: { n: '깃허브', bg: '#ffffff', fg: '#24292f', mut: '#6e7781', card: '#f6f8fa', bd: '#d0d7de', ac: '#0969da' },
    latte: { n: '라테', bg: '#eff1f5', fg: '#4c4f69', mut: '#8c8fa1', card: '#e6e9ef', bd: '#ccd0da', ac: '#8839ef' },
    dawn: { n: '로제 새벽', bg: '#faf4ed', fg: '#575279', mut: '#9893a5', card: '#fffaf3', bd: '#f2e9e1', ac: '#b4637a' },
    dark: { n: '어둡게', bg: '#18191b', fg: '#b4b2ac', mut: '#7f7e79', card: '#212225', bd: '#303236', ac: '#86a2d0', dark: 1 }, // 글씨를 낮춰 눈부심 줄임 (대비 약 8:1)
    gray: { n: '회색', bg: '#2f3237', fg: '#c4c5c8', mut: '#8f939a', card: '#383c42', bd: '#474b53', ac: '#94aede', dark: 1 },
    black: { n: '블랙', bg: '#0b0b0b', fg: '#a3a29e', mut: '#6c6b68', card: '#151516', bd: '#242426', ac: '#7591c2', dark: 1 },
    nord: { n: '노드', bg: '#2e3440', fg: '#c8ced9', mut: '#7f899b', card: '#3b4252', bd: '#434c5e', ac: '#88c0d0', dark: 1 },
    tokyo: { n: '도쿄 나이트', bg: '#1a1b26', fg: '#a9b1d6', mut: '#606a96', card: '#24283b', bd: '#2f334d', ac: '#7aa2f7', dark: 1 },
    gruv: { n: '그루브박스', bg: '#282828', fg: '#d5c4a1', mut: '#928374', card: '#32302f', bd: '#3c3836', ac: '#fabd2f', dark: 1 },
    onedark: { n: '원 다크', bg: '#282c34', fg: '#abb2bf', mut: '#6b7280', card: '#2c313a', bd: '#3e4451', ac: '#61afef', dark: 1 },
    mocha: { n: '모카', bg: '#1e1e2e', fg: '#bac2de', mut: '#7a7f99', card: '#262637', bd: '#313244', ac: '#cba6f7', dark: 1 },
    rose: { n: '로제 파인', bg: '#191724', fg: '#c9c6e0', mut: '#76728f', card: '#1f1d2e', bd: '#26233a', ac: '#ebbcba', dark: 1 },
    dracula: { n: '드라큘라', bg: '#282a36', fg: '#d6d5e0', mut: '#7180b0', card: '#303241', bd: '#3c3f51', ac: '#bd93f9', dark: 1 },
    solard: { n: '솔라라이즈드 다크', bg: '#002b36', fg: '#93a1a1', mut: '#5f7a80', card: '#073642', bd: '#0d4552', ac: '#2aa198', dark: 1 }
  };
  // 테마 고르기: mode d(낮) / n(밤) / a(자동: 폰 다크모드 따라), 낮·밤 테마를 따로 기억
  function sysDark() { try { return matchMedia('(prefers-color-scheme: dark)').matches; } catch (e) { return false; } }
  function themeKey() {
    if (tmpTheme && THEMES[tmpTheme]) return tmpTheme;
    var m = prefs.mode || 'a', dk = m === 'n' || (m === 'a' && sysDark());
    var k = dk ? prefs.nightT : prefs.dayT;
    return THEMES[k] && !!THEMES[k].dark === dk ? k : dk ? 'dark' : 'light';
  }
  var tmpTheme = null, themeSnap = null;
  // 글꼴: 고딕(go) · 명조(my) · 손글씨(hd) · 개성(ds). 웹 글꼴은 고른 것만 불러옴
  var FONTS = {
    pretendard: { n: '프리텐다드', c: 'go', f: '"Pretendard Variable",Pretendard,sans-serif', css: 'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css' },
    notosans: { n: '본고딕', c: 'go', f: '"Noto Sans KR",sans-serif', g: 'Noto+Sans+KR:wght@400;500;700' },
    nanumgothic: { n: '나눔고딕', c: 'go', f: '"Nanum Gothic",sans-serif', g: 'Nanum+Gothic:wght@400;700' },
    nanumbarun: { n: '나눔바른고딕', c: 'go', f: '"Nanum Barun Gothic",sans-serif', css: 'https://cdn.jsdelivr.net/gh/fonts-archive/NanumBarunGothic/NanumBarunGothic.css' },
    nanumsqneo: { n: '나눔스퀘어 네오', c: 'go', f: '"Nanum Square Neo",sans-serif', css: 'https://cdn.jsdelivr.net/gh/fonts-archive/NanumSquareNeo/NanumSquareNeo.css' },
    nanumsq: { n: '나눔스퀘어', c: 'go', f: '"Nanum Square",sans-serif', css: 'https://cdn.jsdelivr.net/gh/fonts-archive/NanumSquare/NanumSquare.css' },
    spoqa: { n: '스포카 한 산스', c: 'go', f: '"Spoqa Han Sans Neo",sans-serif', css: 'https://cdn.jsdelivr.net/gh/fonts-archive/SpoqaHanSansNeo/SpoqaHanSansNeo.css' },
    suit: { n: 'SUIT', c: 'go', f: '"SUIT",sans-serif', css: 'https://cdn.jsdelivr.net/gh/fonts-archive/SUIT/SUIT.css' },
    scdream: { n: '에스코어 드림', c: 'go', f: '"S-Core Dream",sans-serif', css: 'https://cdn.jsdelivr.net/gh/fonts-archive/S-CoreDream/S-CoreDream.css' },
    ibmplex: { n: 'IBM 플렉스 산스', c: 'go', f: '"IBM Plex Sans KR",sans-serif', g: 'IBM+Plex+Sans+KR:wght@400;600' },
    gothica1: { n: '고딕 A1', c: 'go', f: '"Gothic A1",sans-serif', g: 'Gothic+A1:wght@400;600' },
    kopubdotum: { n: 'KoPub 돋움', c: 'go', f: '"KoPub Dotum",sans-serif', css: 'https://cdn.jsdelivr.net/gh/fonts-archive/KoPubDotum/KoPubDotum.css' },
    seoulnamsan: { n: '서울남산', c: 'go', f: '"Seoul Namsan",sans-serif', css: 'https://cdn.jsdelivr.net/gh/fonts-archive/SeoulNamsan/SeoulNamsan.css' },
    lineseed: { n: 'LINE Seed', c: 'go', f: '"LINE Seed KR",sans-serif', css: 'https://cdn.jsdelivr.net/gh/fonts-archive/LINESeedKR/LINESeedKR.css' },
    nexon: { n: '넥슨 Lv1 고딕', c: 'go', f: '"NEXON Lv1 Gothic",sans-serif', css: 'https://cdn.jsdelivr.net/gh/fonts-archive/NEXONLv1Gothic/NEXONLv1Gothic.css' },
    gmarket: { n: 'G마켓 산스', c: 'go', f: '"Gmarket Sans",sans-serif', css: 'https://cdn.jsdelivr.net/gh/fonts-archive/GmarketSans/GmarketSans.css' },
    freesent: { n: '프리젠테이션', c: 'go', f: '"Freesentation",sans-serif', css: 'https://cdn.jsdelivr.net/gh/fonts-archive/Freesentation/Freesentation.css' },
    paperlogy: { n: '페이퍼로지', c: 'go', f: '"Paperlogy",sans-serif', css: 'https://cdn.jsdelivr.net/gh/fonts-archive/Paperlogy/Paperlogy.css' },
    bookkgothic: { n: '부크크 고딕', c: 'go', f: '"Bookk Gothic",sans-serif', css: 'https://cdn.jsdelivr.net/gh/fonts-archive/BookkGothic/BookkGothic.css' },
    elice: { n: '엘리스 디지털배움', c: 'go', f: '"Elice Digital Baeum",sans-serif', css: 'https://cdn.jsdelivr.net/gh/fonts-archive/EliceDigitalBaeum/EliceDigitalBaeum.css' },
    gowundodum: { n: '고운돋움', c: 'go', f: '"Gowun Dodum",sans-serif', g: 'Gowun+Dodum' },
    sys: { n: '시스템 글꼴', c: 'go', f: '-apple-system,system-ui,sans-serif' },
    ridibatang: { n: '리디바탕', c: 'my', f: '"RIDI Batang",serif', css: 'https://cdn.jsdelivr.net/gh/fonts-archive/RIDIBatang/RIDIBatang.css' },
    maruburi: { n: '마루부리', c: 'my', f: '"Maru Buri",serif', css: 'https://cdn.jsdelivr.net/gh/fonts-archive/MaruBuri/MaruBuri.css' },
    notoserif: { n: '본명조', c: 'my', f: '"Noto Serif KR",serif', g: 'Noto+Serif+KR:wght@400;700' },
    nanummyeongjo: { n: '나눔명조', c: 'my', f: '"Nanum Myeongjo",serif', g: 'Nanum+Myeongjo:wght@400;700' },
    gowunbatang: { n: '고운바탕', c: 'my', f: '"Gowun Batang",serif', g: 'Gowun+Batang:wght@400;700' },
    kopubbatang: { n: 'KoPub 바탕', c: 'my', f: '"KoPub Batang",serif', css: 'https://cdn.jsdelivr.net/gh/fonts-archive/KoPubBatang/KoPubBatang.css' },
    hahmlet: { n: '함렛', c: 'my', f: '"Hahmlet",serif', g: 'Hahmlet:wght@400;600' },
    songmyung: { n: '송명', c: 'my', f: '"Song Myung",serif', g: 'Song+Myung' },
    jejumyeongjo: { n: '제주명조', c: 'my', f: '"Jeju Myeongjo",serif', css: 'https://cdn.jsdelivr.net/gh/fonts-archive/JejuMyeongjo/JejuMyeongjo.css' },
    seoulhangang: { n: '서울한강', c: 'my', f: '"Seoul Hangang",serif', css: 'https://cdn.jsdelivr.net/gh/fonts-archive/SeoulHangang/SeoulHangang.css' },
    chosun: { n: '조선100년체', c: 'my', f: '"Chosun Centennial",serif', css: 'https://cdn.jsdelivr.net/gh/fonts-archive/ChosunCentennial/ChosunCentennial.css' },
    bookkmyungjo: { n: '부크크 명조', c: 'my', f: '"Bookk Myungjo",serif', css: 'https://cdn.jsdelivr.net/gh/fonts-archive/BookkMyungjo/BookkMyungjo.css' },
    nanumpen: { n: '나눔손글씨 펜', c: 'hd', f: '"Nanum Pen Script",sans-serif', g: 'Nanum+Pen+Script' },
    nanumbarunpen: { n: '나눔바른펜', c: 'hd', f: '"Nanum Barunpen",sans-serif', css: 'https://cdn.jsdelivr.net/gh/fonts-archive/NanumBarunpen/NanumBarunpen.css' },
    gaegu: { n: '개구', c: 'hd', f: '"Gaegu",sans-serif', g: 'Gaegu:wght@400;700' },
    himelody: { n: '하이멜로디', c: 'hd', f: '"Hi Melody",sans-serif', g: 'Hi+Melody' },
    poorstory: { n: '푸어 스토리', c: 'hd', f: '"Poor Story",sans-serif', g: 'Poor+Story' },
    gamja: { n: '감자꽃', c: 'hd', f: '"Gamja Flower",sans-serif', g: 'Gamja+Flower' },
    kccchassam: { n: 'KCC 차쌤', c: 'hd', f: '"KCC Chassam",sans-serif', css: 'https://cdn.jsdelivr.net/gh/fonts-archive/KCCChassam/KCCChassam.css' },
    singleday: { n: '싱글데이', c: 'hd', f: '"Single Day",sans-serif', g: 'Single+Day' },
    jua: { n: '주아', c: 'ds', f: '"Jua",sans-serif', g: 'Jua' },
    dohyeon: { n: '도현', c: 'ds', f: '"Do Hyeon",sans-serif', g: 'Do+Hyeon' },
    sunflower: { n: '해바라기', c: 'ds', f: '"Sunflower",sans-serif', g: 'Sunflower:wght@300;500' },
    dongle: { n: '동글', c: 'ds', f: '"Dongle",sans-serif', g: 'Dongle' },
    stylish: { n: '스타일리시', c: 'ds', f: '"Stylish",sans-serif', g: 'Stylish' },
    orbit: { n: '오르빗', c: 'ds', f: '"Orbit",sans-serif', g: 'Orbit' },
    yeonsung: { n: '연성', c: 'ds', f: '"Yeon Sung",sans-serif', g: 'Yeon+Sung' },
    cafe24: { n: '카페24 써라운드', c: 'ds', f: '"Cafe24 Ssurround",sans-serif', css: 'https://cdn.jsdelivr.net/gh/fonts-archive/Cafe24Ssurround/Cafe24Ssurround.css' },
    tmoney: { n: '티머니 둥근바람', c: 'ds', f: '"Tmoney Round Wind",sans-serif', css: 'https://cdn.jsdelivr.net/gh/fonts-archive/TmoneyRoundWind/TmoneyRoundWind.css' }
  };
  var FCAT = [['go', '고딕'], ['my', '명조'], ['hd', '손글씨'], ['ds', '개성']];
  var STEPS = [
    ['fs', '글자 크기', 1, 12, 32, function (v) { return v + 'px'; }],
    ['lh', '줄 간격', 0.05, 1.3, 2.6, function (v) { return v.toFixed(2); }],
    ['ps', '문단 간격', 0.1, 0, 2.4, function (v) { return v.toFixed(1); }],
    ['pad', '좌우 여백', 2, 8, 60, function (v) { return v + 'px'; }],
    ['mw', '본문 폭', 20, 400, 1000, function (v) { return v + 'px'; }],
    ['hla', '형광펜 진하기', 10, 20, 100, function (v) { return v + '%'; }]
  ];
  var PK = 'nvtrPrefs';
  var DEF = { theme: 'auto', mode: '', dayT: 'light', nightT: 'dark', pins: [], font: 'pretendard', fontCustom: '', just: 1, dlg: 0, hla: 50, cardD: 'paper', fs: 18, lh: 1.8, ps: 0.9, mw: 680, pad: 24, ind: 0, auto: 1, pre: 1, ts: 0, v: 2, ttsRate: 1, ttsVoice: '', ttsAuto: 1, ttsWake: 0, ttsSleepC: 240 };
  function fill(p) {
    p = p || {}; Object.keys(DEF).forEach(function (k) { if (p[k] == null) p[k] = DEF[k]; });
    if (!p.mode) { // 예전 설정(테마 하나)을 낮/밤 방식으로 옮김
      var o = p.theme, T = THEMES[o];
      if (!T) p.mode = 'a'; else if (T.dark) { p.mode = 'n'; p.nightT = o; } else { p.mode = 'd'; p.dayT = o; }
    }
    if (!Array.isArray(p.pins)) p.pins = [];
    return p;
  }
  var prefs = gget(PK, {}) || {};
  if (!prefs.v) { if (!prefs.font || prefs.font === 'sys') prefs.font = 'pretendard'; prefs.v = 2; } // 고딕(프리텐다드)을 새 기본으로
  prefs = fill(JSON.parse(JSON.stringify(prefs)));
  // 탭 여러 개: 저장할 때 이 탭에서 바꾼 항목만 덮어씀 (예전엔 옛 설정을 통째로 저장해서, 다른 탭에서 끈 '미리 번역'이 다시 켜지곤 했음)
  // prefsBase = 이 탭이 마지막으로 읽거나 저장한 값. 이것과 다른 항목이 이 탭에서 바꾼 것
  function pclone(o) { return JSON.parse(JSON.stringify(o)); }
  var prefsBase = pclone(prefs);
  function psame(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
  function savePrefs() {
    var S = fill(pclone(gget(PK, null) || prefsBase));
    Object.keys(prefs).forEach(function (k) { if (k !== 'ts' && !psame(prefs[k], prefsBase[k])) S[k] = pclone(prefs[k]); });
    S.ts = Date.now(); gset(PK, S);
    syncPrefsFrom(S);
  }
  // 다른 탭에서 저장한 설정 받기. 바뀐 게 있으면 true
  function syncPrefs() { var S = gget(PK, null); return S ? syncPrefsFrom(fill(pclone(S))) : false; }
  function syncPrefsFrom(S) {
    var ch = false;
    Object.keys(S).forEach(function (k) { if (!psame(prefs[k], S[k])) { prefs[k] = pclone(S[k]); ch = true; } });
    prefsBase = pclone(S); return ch;
  }
  var loadedFonts = {};
  // 직접 입력한 글꼴: 이름(구글 폰트 이름이면 불러옴) 또는 글꼴 파일 주소(.woff2 등)
  function customFont() {
    var v = String(prefs.fontCustom || '').trim(); if (!v) return null;
    if (/^https?:\/\//i.test(v)) {
      if (/\.css(\?|$)/i.test(v)) return { f: 'NvCustom,sans-serif', css: v, url: 1 };
      return { f: '"NvCustom",sans-serif', face: v };
    }
    return { f: '"' + v.replace(/"/g, '') + '",sans-serif', g: v.replace(/\s+/g, '+') };
  }
  function loadCustom() {
    var C = customFont(); if (!C || loadedFonts['c:' + prefs.fontCustom]) return; loadedFonts['c:' + prefs.fontCustom] = 1;
    if (C.face) { var st = document.createElement('style'); st.textContent = '@font-face{font-family:"NvCustom";src:url("' + C.face.replace(/"/g, '') + '");font-display:swap}'; document.head.appendChild(st); return; }
    var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = C.css || ('https://fonts.googleapis.com/css2?family=' + C.g + '&display=swap'); document.head.appendChild(l);
  }
  function loadFont(key) {
    if (key === 'custom') { loadCustom(); return; }
    var F = FONTS[key]; if (!F || loadedFonts[key] || (!F.g && !F.css)) return; loadedFonts[key] = 1;
    var l = document.createElement('link'); l.rel = 'stylesheet';
    l.href = F.css || ('https://fonts.googleapis.com/css2?family=' + F.g + '&display=swap');
    document.head.appendChild(l);
  }
