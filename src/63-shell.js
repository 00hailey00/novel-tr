
  var host = document.createElement('div');
  host.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;z-index:2147483646;display:block';
  document.body.appendChild(host);
  var root = host.attachShadow({ mode: 'open' });
  root.innerHTML = '<style>' + css + '</style>' +
    '<div class="app"><div class="sc"><main class="wrap"></main><div class="tail"></div></div>' +
    '<header class="top"><button class="ib" data-act="lib" aria-label="서재">' + I.lib + '</button><div class="tt"><b></b><span></span></div>' +
    '<button class="ib" data-act="toc" aria-label="목차">' + I.toc + '</button></header>' +
    '<div class="bot">' +
    '<nav class="btns"><button class="nb" data-act="prev">' + I.prev + '이전 화</button><button class="nb" data-act="aa">' + I.aa + '보기</button>' +
    '<button class="nb" data-act="toc">' + I.toc + '목차</button><button class="nb fsb" data-act="fs">' + I.full + '전체화면</button>' +
    '<button class="nb ttsb" data-act="tts">' + I.ear + '듣기</button>' +
    '<button class="nb nx" data-act="next">' + I.next + '다음 화</button></nav></div>' +
    '<div class="pg"><div class="ph"><button class="ib" data-act="pgClose" aria-label="닫기">' + I.back + '</button><h3></h3><button class="ed" data-act="libEdit">편집</button></div><div class="pb"></div></div>' +
    '<div class="scrim" data-act="close"></div><div class="pn"></div><div class="toast"></div></div>';
  var $ = function (q) { return root.querySelector(q); };
  var app = $('.app'), sc = $('.sc'), wrap = $('.wrap'), tail = $('.tail'), topB = $('.top b'), topS = $('.top span'),
    pn = $('.pn'), toastEl = $('.toast'), pg = $('.pg'), pgT = $('.pg h3'), pgB = $('.pg .pb'), edBtn = $('.pg .ed');

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  // 대사 표시: 따옴표로 둘러싼 부분을 <span class="dq">로 감쌈 (보이는 모양은 설정의 '대사 강조'가 정함)
  var DQ = /(["“][^"“”]{1,600}?["”]|「[^「」]{1,600}?」|『[^『』]{1,600}?』|‘[^‘’]{1,400}?’)/g;
  // 대체어: 번역 설정의 '황부/부황, 영희/령희' → 화면에 보일 때 앞말을 뒷말로 바꿈 (저장된 번역은 그대로라 언제든 되돌릴 수 있음)
  var repMemo = { src: null, list: [] };
  function repList() {
    var src = (cfg() || {}).rep || '';
    if (src !== repMemo.src) {
      repMemo.src = src;
      repMemo.list = src.split(/[\n,，、;]+/).map(function (x) { var m = x.split(/\s*(?:\/|=|→|->|>)\s*/); return m.length >= 2 && m[0].trim() && m[1].trim() ? [m[0].trim(), m[m.length - 1].trim()] : null; })
        .filter(Boolean).sort(function (a, b) { return b[0].length - a[0].length; });
    }
    return repMemo.list;
  }
  function applyRep(t) {
    var L = repList(); if (!L.length || !t) return t;
    t = String(t); L.forEach(function (r) { t = t.split(r[0]).join(r[1]); });
    return t;
  }
  function setTr(p, text) {
    text = applyRep(String(text));
    if (!/["“「『‘]/.test(text)) { p.textContent = text; return p; }
    var h = text.replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; })
      .replace(DQ, function (m) { return '<span class="dq' + (m.charAt(0) === '‘' ? ' th' : '') + '">' + m + '</span>'; });
    if (h.indexOf('<span') < 0 && /^\s*["“「『]/.test(text)) h = '<span class="dq">' + h + '</span>'; // 닫는 따옴표 없이 문단 끝까지 이어지는 대사
    p.innerHTML = h;
    return p;
  }
  function trP(cls, text) { return setTr(el('p', cls), text); }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var toastT;
  function toast(t) { toastEl.textContent = t; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('on'); }, 2200); }
  function buzz() { try { navigator.vibrate && navigator.vibrate(8); } catch (e) { } }
