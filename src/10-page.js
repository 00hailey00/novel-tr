  var SEL = ['#content', '#chaptercontent', '#chapterContent', '#booktxt', '#nr1', '#htmlContent',
    '#txt', '#TextContent', '.read-content', '.readcontent', '.txtnav', '.content', 'article'];
  var NEXT = /下一?[章页頁节節话話篇张張回]|[后後]一[章页頁节節]|^\s*next|next\s*(page|chapter|part|episode)|다음\s*[화장페]|^\s*[›»→>]+\s*$|(next|continue)\s*[›»→>]+\s*$/i;
  var PREV = /上一?[章页頁节節话話篇张張回]|前一[章页頁节節]|^\s*prev|previous|이전\s*[화장페]|^\s*[‹«←<]+\s*(prev|back)?\s*$/i;
  var NV = { next: /(?:next_?page|nextpage|next_?url|nexturl|next_?chapter|next_?link|nextlink)\s*[:=]\s*['"]([^'"]+)['"]/i,
    prev: /(?:pre(?:v|vious)?_?page|prevpage|prepage|prev?_?url|preurl|prev?_?chapter|prev?_?link)\s*[:=]\s*['"]([^'"]+)['"]/i };
  var LK = 'nvtrLinks';
  function learned() { return gget(LK, {}) || {}; }
  function hostOf(u) { try { return new URL(u).host.replace(/^www\./, ''); } catch (e) { return location.host.replace(/^www\./, ''); } }
  function learn(kind, t, u) { var L = learned(); L[hostOf(u || location.href) + ':' + kind] = t; gset(LK, L); }

  function own(el) {
    var s = 0;
    for (var i = 0; i < el.childNodes.length; i++) {
      var n = el.childNodes[i];
      if (n.nodeType === 3) s += n.textContent.trim().length;
      else if (n.nodeType === 1 && /^(P|SPAN|FONT|BR)$/.test(n.tagName)) s += n.textContent.trim().length;
    }
    return s;
  }
  // 사이트 광고·회원 안내 문구 (본문으로 착각하지 않게)
  var AD = /\$\s*\d+(\.\d+)?\s*USD|\bVIP\b|Apple\s*Pay|Google\s*Pay|WebATM|ATM\s*[轉转]帳|[月季年]卡\s*\$|信用卡|免[費费][註注][冊册]|立即登[入录錄]|登[入录錄]\s*\/|登[入录錄]後|[註注][冊册]後|章[節节][報报][錯错]|[書书][頁页]\s*\/\s*目[錄录]|[廣广]告[總总立全]|[廣广]告[清跳]|全站[廣广]告|一杯珍奶|雲端[書书]架|[書书]架同步|[評评][論论]互[動动]|付款功能|oop\.tw/i;
  var ADEN = /(read|find|enjoy)\s+(the\s+)?(latest|newest|original|more|full)\s+(chapters?|novels?|version)|novel\s*bin|freewebnovel|lightnovel(pub|world)|webnovel\.com|wuxiaworld|royalroad\.com|stolen\s+(from|content)|(support|thank)\s+(the\s+)?(author|translator)|patreon|ko-?fi\.com|discord\.gg|please\s+(report|bookmark|vote|rate|comment)|tip:\s*you\s+can\s+use|arrow\s+keys|(updated|uploaded|translated)\s+(by|from|at)\s+\S+\.(com|net|org)|if\s+you\s+find\s+any\s+errors|advertisement|sponsored\s+content/i;
  // 영어 사이트가 문단 중간에 끼워 넣는 도용 방지·홍보 문장 (예: "If you're not reading this on Foxaholic, it was stolen.")만 문장 단위로 뺌
  var ADENS = /\b(foxaholic|novelupdates|wuxiaworld|webnovel|royalroad|scribblehub|lightnovel\w*|novel\s*bin|fanmtl|wattpad)\b|\b[a-z0-9-]+\.(com|net|org|io)\b|\b(stolen|steal(ing)?|pirat(ed|ing))\b|not\s+reading\s+(this\s+)?(on|at|from)|read\s+(this|it|the\s+\w+)\s+(on|at)\s+\w|(original|official)\s+(site|source|translation|website)|support\s+(us|me|the\s+translators?)|\bdiscord\b|patreon|ko-?fi|\b(translator|editor|proofreader|TL|ED|PR)\s*:|\bTL\s*note/i;
  function enAdCut(l) {
    if (!l || latLen(l) < hanOnly(l) * 3 || !ADENS.test(l)) return l;
    return l.split(/(?<=[.!?…]["'’”)]*)\s+/).filter(function (x) { return !ADENS.test(x); }).join(' ').trim();
  }
  function adLine(l) { return l.length < 160 && (AD.test(l) || ADEN.test(l)); }
  var SKIP = /^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA|NAV|HEADER|FOOTER|ASIDE|BUTTON|SELECT|OPTION|A|H1|H2|H3)$/;
  // 글 양 재기: 한자 한 글자 ≈ 영문자 3.5개로 쳐서 중국어·영어 소설을 같은 기준으로 봄
  function hanOnly(t) { var m = String(t || '').match(/[㐀-鿿]/g); return m ? m.length : 0; }
  function latLen(t) { var m = String(t || '').match(/[A-Za-z]/g); return m ? m.length : 0; }
  function hanLen(t) { return hanOnly(t) + Math.floor(latLen(t) / 3.5); }
  // 원문 언어: 한자가 조금이라도 많으면 중국어, 영문이 대부분이면 영어
  function langOf(t) { var h = hanOnly(t), l = latLen(t); return h * 6 < l && l > 60 ? 'en' : 'zh'; }
  // 본문 찾기: ① 흔한 본문 id/class ② 글자(한자) 수 점수 — 글이 직접 담긴 요소에 전부, 그 위 단계에 절반·4분의 1을 더해 가장 높은 곳
  function findBody(doc) {
    var selHit = null;
    for (var i = 0; i < SEL.length; i++) {
      var e = doc.querySelector(SEL[i]);
      if (e && hanLen(e.textContent) > 150 && own(e) > 100) return e;
      if (e && !selHit && hanLen(e.textContent) >= 4 && !adLine(e.textContent.replace(/\s+/g, ' ').trim().slice(0, 150))) selHit = e;
    }
    if (!doc.body) return null;
    var score = new Map(), tw = doc.createTreeWalker(doc.body, 4 /* SHOW_TEXT */), n, cnt = 0;
    while ((n = tw.nextNode()) && cnt++ < 60000) {
      var len = hanLen(n.nodeValue); if (len < 4 || adLine(n.nodeValue.trim())) continue;
      var p = n.parentElement, bad = false;
      for (var q = p; q && q !== doc.body; q = q.parentElement) if (SKIP.test(q.tagName)) { bad = true; break; }
      if (bad || !p) continue;
      if (/^(P|SPAN|FONT|B|I|EM|STRONG|BR)$/.test(p.tagName) && p.parentElement && p.parentElement !== doc.body) p = p.parentElement; // 문단 하나 대신 문단을 모은 상자에 점수
      for (var k = 0, w = 1; p && p !== doc.documentElement && k < 3; k++, w /= 2, p = p.parentElement) score.set(p, (score.get(p) || 0) + len * w);
    }
    var best = null, bs = 0;
    score.forEach(function (v, k) { if (v > bs) { bs = v; best = k; } });
    if (selHit && (!best || bs < 300 || selHit.contains(best) || best.contains(selHit))) return selHit; // 짧은 화: 흔한 본문 상자 우선
    if (best && bs > 80) return best;
    var b = 0, all = doc.body.querySelectorAll('div,article,section,td,dd');
    for (var j = 0; j < all.length; j++) { var v = own(all[j]); if (v > b) { b = v; best = all[j]; } }
    return best;
  }
  // 화면에 보이는 순서와 HTML 순서가 다른 사이트(문단을 섞어 두고 CSS로 제자리에 보이게 하는 복사 방지) 대비:
  // 실제로 그려진 위치(위→아래) 순서를 data-nvo로 적어 두면 lines()가 그 순서로 읽음
  function visualOrder(el) {
    try {
      if (!el || !el.ownerDocument || !el.ownerDocument.defaultView) return;
      var kids = [].slice.call(el.children).filter(function (k) { return hanLen(k.textContent) > 0; });
      if (kids.length < 4) return;
      var rs = kids.map(function (k) { var r = k.getBoundingClientRect(); return { k: k, t: r.top, l: r.left, h: r.height }; });
      if (!rs.some(function (r) { return r.h > 0; })) return; // 화면에 안 그려짐(배치 정보 없음)
      var inv = 0; for (var i = 1; i < rs.length; i++) if (rs[i].h > 0 && rs[i - 1].h > 0 && rs[i].t < rs[i - 1].t - 2) inv++;
      if (inv < Math.max(2, rs.length * 0.2)) return; // 거의 순서대로면 그대로
      rs.slice().sort(function (a, b) { return a.t - b.t || a.l - b.l; }).forEach(function (r, n) { r.k.setAttribute('data-nvo', n); });
    } catch (e) { }
  }
  // 글자를 거꾸로 적어 두고 CSS로 바로 보이게 하는 복사 방지(oop.tw 등): 화 뒷부분이 문단마다 글자 순서도, 문단 순서도 거꾸로 들어 있음.
  // 그대로 보내면 모델이 뜻 모를 글을 받아 이야기를 지어냄. 문장부호 위치로 거꾸로 된 줄을 알아보고, 그런 줄이 이어진 구간을 바로 돌림
  function revFlag(l) {
    if (hanOnly(l) < 4) return 0;
    var r = (/^[。！？!?…」』”’）)，、；：～~]/.test(l) ? 1 : 0) + (/[「『“‘（(]$/.test(l) ? 1 : 0), n = (/[。！？!?…」』”’）)～~]$/.test(l) ? 1 : 0) + (/^[「『“‘（(]/.test(l) ? 1 : 0);
    return r > n ? 1 : n > r ? -1 : 0;
  }
  function unreverse(L, keepOrder) {
    var f = L.map(revFlag), out = L.slice(), i = 0;
    while (i < L.length) {
      if (f[i] !== 1) { i++; continue; }
      var a = i, b = i, pos = 0;
      for (var j = i; j < L.length && f[j] !== -1; j++) if (f[j] === 1) { b = j; pos++; }
      if (pos >= 3) { // 한두 줄은 우연일 수 있어서 세 줄 넘게 이어질 때만
        var seg = L.slice(a, b + 1).map(function (x) { return Array.from(x).reverse().join(''); });
        if (!keepOrder) seg.reverse(); // 화면에 그려진 위치로 문단 순서를 이미 바로잡았으면 글자만
        for (var k = 0; k < seg.length; k++) out[a + k] = seg[k];
      }
      i = b + 1;
    }
    return out;
  }
  // 문단 구분 없이 한 덩어리로 붙어 있는 본문: 문장 끝에서 나눠 적당한 길이의 문단으로 (한 줄로 보내면 모델이 문단을 마음대로 나누고 지어내기 쉬움)
  function splitLong(L) {
    var out = [];
    L.forEach(function (l) {
      var en = langOf(l) === 'en', max = en ? 2500 : 600, cut = en ? 800 : 220;
      if (l.length <= max) { out.push(l); return; }
      var ss = l.match(en ? /[^.!?]+[.!?]+["'”’)]*\s*|[^.!?]+$/g : /[^。！？!?]+[。！？!?…]+[」』”’）)]*|[^。！？!?]+$/g) || [l], cur = '';
      ss.forEach(function (x) { if (cur && cur.length + x.length > cut) { out.push(cur.trim()); cur = ''; } cur += x; });
      if (cur.trim()) out.push(cur.trim());
    });
    return out;
  }
  function lines(el) {
    var L = lines0(el);
    // 화면에 글이 많은데 거의 못 읽었으면(숨김 판단이 지나쳤거나 특이한 구조) 화면에 그려진 글자 그대로
    if (L.length < 3 && el.ownerDocument && el.ownerDocument.defaultView && typeof el.innerText === 'string') {
      var it = el.innerText.split(/\n+/).map(function (x) { return enAdCut(x.replace(/[\u200b-\u200f\u2060\ufeff\u00ad]/g, '').trim()); }).filter(function (x) { return /[^\s\p{P}\p{S}]/u.test(x) && !adLine(x); });
      if (hanLen(it.join('')) > hanLen(L.join('')) * 2 + 100) L = it;
    }
    return splitLong(unreverse(L, L.vo));
  }
  function lines0(el) {
    visualOrder(el);
    // 실제 화면에서 숨겨진 요소는 빼고 복사 (사이트가 끼워 넣은 가짜 글자 방지)
    var win = el.ownerDocument && el.ownerDocument.defaultView, hid = [], mute = [];
    if (win && win.getComputedStyle) {
      [el].concat([].slice.call(el.querySelectorAll('*'))).forEach(function (x) {
        try { var cs = win.getComputedStyle(x); if (cs.display === 'none') hid.push(x); else if (cs.visibility === 'hidden' || parseFloat(cs.fontSize) === 0) mute.push(x); } catch (e) { }
      });
    }
    hid.forEach(function (x) { x.setAttribute('data-nvhid', '1'); });
    mute.forEach(function (x) { x.setAttribute('data-nvmute', '1'); });
    var c = el.cloneNode(true);
    hid.forEach(function (x) { x.removeAttribute('data-nvhid'); });
    mute.forEach(function (x) { x.removeAttribute('data-nvmute'); });
    c.querySelectorAll('[data-nvhid],[hidden],[style*="display:none"],[style*="display: none"]').forEach(function (x) { x.remove(); });
    // 글자 크기 0, 안 보이게 한 요소는 그 요소에 바로 든 글자만 뺌: 부모를 0으로 두고 문단마다 크기를 다시 주는 사이트는 문단이 살아야 함
    if (!win || !win.getComputedStyle) (function walk(e, z) {
      var st = (e.getAttribute && e.getAttribute('style') || '').replace(/\s+/g, '').toLowerCase(), m = st.match(/font-size:([\d.]+)/), v = st.match(/visibility:(hidden|visible)/);
      if (m) z.f = parseFloat(m[1]) === 0; if (v) z.v = v[1] === 'hidden';
      if (z.f || z.v) e.setAttribute('data-nvmute', '1');
      [].forEach.call(e.children, function (k) { walk(k, { f: z.f, v: z.v }); });
    })(c, { f: false, v: false });
    c.querySelectorAll('[data-nvmute]').forEach(function (x) { [].slice.call(x.childNodes).forEach(function (t) { if (t.nodeType === 3) t.remove(); }); });
    var ord = [].filter.call(c.children, function (k) { return k.hasAttribute('data-nvo'); });
    if (ord.length > 3) ord.sort(function (a, b) { return a.getAttribute('data-nvo') - b.getAttribute('data-nvo'); }).forEach(function (k) { c.appendChild(k); });
    c.querySelectorAll('script,style,a,button,ins,iframe,noscript,h1').forEach(function (x) { x.remove(); });
    c.querySelectorAll('br').forEach(function (x) { x.replaceWith('\n'); });
    c.querySelectorAll('p,div').forEach(function (x) { x.append('\n'); });
    var out = c.textContent.split(/\n+/).map(function (s) {
      return enAdCut(s.replace(/[\u200b-\u200f\u2060\ufeff\u00ad]/g, '').replace(/^[\s　 ]+|[\s　 ]+$/g, ''));
    }).filter(function (s) { return /[^\s\p{P}\p{S}]/u.test(s) && !adLine(s); });
    out.vo = ord.length > 3; return out;
  }
  // 사이트가 제목을 늦게 채우는 동안 보이는 '불러오는 중' 문구 (제목으로 쓰면 안 됨)
  var LOADT = /^[\s(（\[]*(載入中|载入中|加載中|加载中|讀取中|读取中|正在加載|正在加载|loading|로딩\s*중|불러오는\s*중|읽어\s*오는\s*중)[\s.…。．·!！)）\]]*$/i;
  function titleOf(doc) {
    var h = doc.querySelector('h1') || doc.querySelector('.bookname h1, .title, h2');
    var t = (h ? h.textContent : doc.title).replace(/\s+/g, ' ').trim();
    if (LOADT.test(t)) { // h1이 아직 '載入中…'이면 페이지 제목(<title>)에서
      var dt = (doc.title || '').split(/\s[-_|｜–—]\s|_|｜/)[0].replace(/\s+/g, ' ').trim();
      t = dt && !LOADT.test(dt) ? dt : '';
    }
    // 화 제목이 번호뿐이면(예: "027") 페이지 제목(<title>)에 소제목이 더 있는지 확인
    var bare = t.replace(/[(（]\s*\d+\s*\/\s*\d+\s*[)）]/, '').trim();
    if (/^(第\s*)?[\d零〇一二三四五六七八九十百千]{1,6}\s*[章回节節话話]?$/.test(bare) && doc.title) {
      var seg = doc.title.split(/\s[-_|｜–—]\s|_|｜/)[0].replace(/\s+/g, ' ').trim();
      if (seg.indexOf(bare) === 0 && seg.length > bare.length + 1 && seg.length < 60) t = t.replace(bare, seg);
    }
    return t;
  }
  // 소제목을 h1이 아니라 본문 첫 줄에 적는 사이트(oop.tw 등): 제목이 번호뿐이고 첫 줄이 짧고 문장부호로 안 끝나면 소제목으로 올림
  // 그런 사이트로 한 번 확인되면(subHost) '…건가?', '들을게요…'처럼 끝나는 짧은 첫 줄도 소제목으로 받아들임
  function subLine(s, loose) {
    s = String(s || '').trim();
    if (s.length < (/[一-鿿]/.test(s) ? 2 : 4) || /https?:|www\./i.test(s)) return false;
    // 확인된 사이트: 첫 줄이 짧으면 '……'·'?'·따옴표로 끝나도 소제목 (마침표·쉼표로 끝나는 건 문장으로 봄)
    if (loose) return s.length <= 32 && !/[。.，,、:：]$/.test(s.replace(/[”」』"'’)）]+$/, ''));
    return s.length <= 40 && !/^[“「『"'‘(（\[【〔—\-]/.test(s) && !/[。.！!？?…”」』"'’~～)）\]】〕:：，,、]$/.test(s);
  }
  function subHost(u, set) {
    var H = gget('subHost', {}) || {}, h = hostOf(u);
    if (set && !H[h]) { H[h] = 1; gset('subHost', H); }
    return !!H[h];
  }
  function liftSub(t, L, loose) {
    if (stripNum(t) || !L || L.length < 3) return { t: t, L: L };
    var i = 0;
    if (!stripNum(L[0]) || L[0].replace(/\s+/g, '') === String(t).replace(/\s+/g, '')) i = 1; // 본문 첫 줄이 '第3章'처럼 제목 되풀이면 건너뜀
    if (L.length - i < 3 || !subLine(L[i], loose)) return { t: t, L: L };
    return { t: (t + ' ' + L[i]).trim(), L: L.slice(i + 1), lifted: 1 };
  }
  // 엄격하게 먼저 보고, 그 사이트가 '첫 줄 소제목' 사이트로 확인됐으면 느슨하게 한 번 더
  function liftFor(u, t, L) {
    var r = liftSub(t, L);
    if (r.lifted) { subHost(u, 1); return r; }
    return subHost(u) ? liftSub(t, L, 1) : r;
  }
  // 이미 번역해 둔 화: 번역본 첫 줄이 소제목이면 제목으로 옮김
  function liftCached(u, v) {
    v = v || cacheGet(u);
    if (!v || !v.lines || stripNum(v.title || '')) return v;
    var r = liftFor(u, v.title || '', v.lines);
    if (!r.lifted) return v;
    var cut = v.lines.length - r.L.length;
    v.title = r.t; v.lines = r.L;
    if (v.parts && v.parts.length) v.parts[0] = Math.max(0, v.parts[0] - cut);
    cachePut(u, v, (cIndex()[ckey(u)] || {}).w);
    return v;
  }
  function linkCands(doc, base) {
    var out = [], seen = {};
    [].forEach.call(doc.querySelectorAll('a,[onclick]'), function (a) {
      var u = null, h = a.getAttribute('href'), oc = a.getAttribute('onclick') || '';
      if (h && !/^\s*(javascript:|#|mailto:|tel:)/i.test(h)) u = h;
      else {
        var m = (oc + ' ' + (h || '')).match(/(?:location(?:\.href)?|window\.open|\.href)\s*(?:=|\()\s*['"]([^'"]+)['"]/);
        if (m) u = m[1];
      }
      if (!u) return;
      try { u = new URL(u, base).href; } catch (e) { return; }
      if (u.split('#')[0] === base.split('#')[0] || !/^https?:/.test(u)) return;
      var t = (a.textContent + ' ' + (a.title || '') + ' ' + (a.getAttribute('aria-label') || '') + ' ' +
        [].map.call(a.querySelectorAll('img[alt]'), function (i) { return i.alt; }).join(' ')).replace(/\s+/g, ' ').trim();
      if (seen[u + '|' + t]) return; seen[u + '|' + t] = 1;
      out.push({ t: t, u: u });
    });
    return out;
  }
  function findLink(doc, base, kind, cands) {
    var i, L = learned()[hostOf(base) + ':' + kind];
    if (L) for (i = 0; i < cands.length; i++) if (cands[i].t === L) return cands[i].u;
    var r = doc.querySelector(kind === 'next' ? 'link[rel~=next][href],a[rel~=next][href]' : 'link[rel~=prev][href],a[rel~=prev][href]');
    if (r) { try { return new URL(r.getAttribute('href'), base).href; } catch (e) { } }
    var RX = kind === 'next' ? NEXT : PREV;
    for (i = 0; i < cands.length; i++) if (cands[i].t.length <= 40 && RX.test(cands[i].t)) return cands[i].u;
    // 글자 없이 화살표 아이콘만 있는 버튼: class·id·title 이름으로 (워드프레스 소설 테마 .nav-next / .next_page 등)
    var SEL = kind === 'next' ? '.nav-next a[href],a.next_page[href],a.next-chap[href],a.nextchap[href],a.next-chapter[href],a#next[href],a#next_chap[href],a[title*="Next" i][href],a[aria-label*="next" i][href],a[class*="next" i][href],[class*="next" i]>a[href]'
      : '.nav-previous a[href],a.prev_page[href],a.prev-chap[href],a.prevchap[href],a.prev-chapter[href],a#prev[href],a#prev_chap[href],a[title*="Prev" i][href],a[aria-label*="prev" i][href],a[class*="prev" i][href],[class*="prev" i]>a[href]';
    try {
      var bs = String(base).replace(/[?#].*$/, '');
      var hit = [].filter.call(doc.querySelectorAll(SEL), function (a) { var h = a.getAttribute('href') || ''; if (/^\s*(javascript|#)/i.test(h)) return false; var u = new URL(h, base).href; return /^https?:/.test(u) && u.replace(/[?#].*$/, '') !== bs; })[0];
      if (hit) return new URL(hit.getAttribute('href'), base).href;
    } catch (e) { }
    // 화 고르기 선택 상자: 지금 화의 앞뒤 칸
    try {
      var os = [].filter.call(doc.querySelectorAll('select option'), function (o) { return /^(https?:)?\/\/|^\//.test(o.getAttribute('data-redirect') || o.getAttribute('value') || ''); });
      if (os.length >= 2) {
        var uu = os.map(function (o) { return new URL(o.getAttribute('data-redirect') || o.getAttribute('value'), base).href; });
        var bn = String(base).replace(/[?#].*$/, '').replace(/\/$/, ''), ci = -1;
        uu.forEach(function (u, k) { if (ci < 0 && (u.replace(/[?#].*$/, '').replace(/\/$/, '') === bn || os[k].selected)) ci = k; });
        if (ci >= 0) {
          var n0 = chNum(os[ci].textContent), n1 = chNum(os[ci + 1 < os.length ? ci + 1 : ci - 1].textContent);
          var desc = n0 != null && n1 != null ? (ci + 1 < os.length ? n1 < n0 : n1 > n0) : false; // 최신 화가 위에 오는 상자
          var nk = (kind === 'next') !== desc ? ci + 1 : ci - 1;
          if (nk >= 0 && nk < uu.length) return uu[nk];
        }
      }
    } catch (e) { }
    var src = [].map.call(doc.querySelectorAll('script'), function (x) { return x.textContent; }).join('\n');
    var m = src.match(NV[kind]);
    if (m) { try { return new URL(m[1], base).href; } catch (e) { } }
    return null;
  }
  function chapterOf(doc, url) {
    var body = findBody(doc);
    if (!body) throw new Error('본문을 찾지 못했어요');
    var cands = linkCands(doc, url);
    // 한 화가 여러 쪽으로 나뉜 사이트: "(2 / 2)" 같은 쪽 표시
    var part = null, PR = /^[(（\[]?\s*(\d{1,2})\s*\/\s*(\d{1,2})\s*[)）\]]?$/;
    [].some.call(doc.querySelectorAll('h1,h2,h3,div,span,p,small,em'), function (x) {
      if (x.children.length > 1) return false;
      var m = x.textContent.trim().match(PR) || (/^H[123]$/.test(x.tagName) && x.textContent.match(/[(（]\s*(\d{1,2})\s*\/\s*(\d{1,2})\s*[)）]\s*$/));
      if (m && +m[1] >= 1 && +m[1] <= +m[2] && +m[2] > 1) { part = [+m[1], +m[2]]; return true; } return false;
    });
    var t0 = titleOf(doc), pg = pageOf(t0), next = findLink(doc, url, 'next', cands);
    // 한 화를 '(第1页)', '(第2页)'처럼 여러 페이지로 나눈 사이트: '下一页'(다음 페이지) 링크가 같은 화의 뒤쪽
    // 페이지 표시, 따로 있는 '下一章' 링크, 주소 모양(_2 등) 중 하나라도 맞아야 이어지는 페이지로 봄 (다음 화 버튼을 '下一页'라고 쓰는 사이트도 있어서)
    var np = null, nc = null;
    cands.forEach(function (c) {
      if (c.t.length > 20 || c.u === url) return;
      if (!np && /下一?[页頁]|下[页頁]|next\s*page|다음\s*(페이지|쪽)/i.test(c.t)) np = c.u;
      else if (!nc && /下一?[章节節话話回]|next\s*chapter|다음\s*화/i.test(c.t)) nc = c.u;
    });
    // 글자 없이 그림만 있는 '다음 페이지' 버튼(360xs 등): 본문 뒤의 그림 링크 중 같은 작품 폴더의 것. '이 화가 안 끝났다'는 안내나 페이지 표시가 있을 때만.
    // 이런 버튼은 페이지의 스크립트가 주소를 넣는 경우가 많아서(받아 온 HTML의 주소는 엉뚱한 곳), pageImg 표시를 해 두고 prefetch가 진짜로 열어 다시 읽음
    var btxt = body.textContent || '', note = CONTRX.test(btxt), ended = /本章[节節]?(已?完结|完結|完)[)）。]|本章完/.test(btxt), pageImg = false, pageMiss = false, next0 = next;
    if (!np && !ended && (note || (pg && !nc))) np = scriptNext(doc, url); // 버튼 주소를 스크립트 안에 숨긴 사이트(360xs): 스크립트에서 찾음
    if (!np && !ended && (note || (pg && !nc))) { // 마지막 페이지('本章节完结', '下一章' 링크가 있음)에서는 찾지 않음
      var dir = workId(url);
      np = ([].filter.call(doc.querySelectorAll('a[href]'), function (a) {
        if ((a.textContent || '').trim() || !a.querySelector('img') || !(body.compareDocumentPosition(a) & 4)) return false;
        if (/pre|back|return|top/i.test((a.className || '') + ' ' + (a.id || ''))) return false; // '이전' 버튼(book_pre, funprev 등)은 빼고
        try { var u = new URL(a.getAttribute('href'), url).href; } catch (e) { return false; }
        return u !== url && u.indexOf(dir) === 0 && u.length > dir.length && !/\/$/.test(u); // 작품 첫 화면(폴더 주소)은 빼고
      }).map(function (a) { return new URL(a.getAttribute('href'), url).href; })[0]) || null;
      pageImg = !!np;
    }
    if (np && !ended && (pg || note || (nc && nc !== np) || contOf(url, np))) {
      next = np;
      if (!part) part = [pg ? pg.n : 1, pg && pg.m ? pg.m : (pg ? pg.n : 1) + 1];
      if (part[0] >= part[1]) part[1] = part[0] + 1;
      if (!(pg && pg.m)) part.open = 1; // 전체 페이지 수를 모름
    } else if (note && !ended) { // 사이트는 '이 화가 안 끝났다'고 하는데 다음 페이지 주소를 못 찾음: 마지막 페이지로 치지 않고, 다음 화로 건너뛰지도 않음
      var pn0 = pg ? pg.n : 1; part = [pn0, pn0 + 1]; part.open = 1; next = null; pageMiss = true;
      console.warn('[novel-tr] 이 화는 다음 페이지가 있는데 주소를 못 찾았어요:', url);
    } else if (!part && pg && pg.n > 1) part = [pg.n, pg.m || pg.n]; // 마지막 페이지
    var ls = liftFor(url, t0.replace(/\s*[(（]\s*\d{1,2}\s*\/\s*\d{1,2}\s*[)）]\s*$/, '').replace(PGRX, ''), lines(body).filter(function (l) { return !(l.length < 60 && (CONTRX.test(l) || /阅读模式|閱讀模式/.test(l))); }));
    return { url: url, part: part, title: ls.t, lines: ls.L, links: cands.filter(function (c) { return c.t; }).slice(0, 120),
      next: next, prev: findLink(doc, url, 'prev', cands), pageImg: pageImg && next === np, next0: next0, pageMiss: pageMiss };
  }
  // 제목 끝의 페이지 표시: (第2页) (2/3页) 第2页 (2页) 등 → {n: 2, m: 3 또는 없음}
  // p,a,c,k,e,d 꼴로 감싼 스크립트(흔한 자바스크립트 압축기)를 실행하지 않고 풀어서 글자로
  function unpackJs(src) {
    var out = [], re = /\}\s*\(\s*'((?:\\.|[^'\\])*)'\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*'((?:\\.|[^'\\])*)'\.split\(\s*'\|'\s*\)/g, m;
    while ((m = re.exec(src))) {
      var p = m[1].replace(/\\(.)/g, '$1'), a = +m[2], c = +m[3], k = m[4].split('|'), d = {};
      var enc = function (n) { return (n < a ? '' : enc(Math.floor(n / a))) + ((n = n % a) > 35 ? String.fromCharCode(n + 29) : n.toString(36)); };
      while (c--) d[enc(c)] = k[c] || enc(c);
      out.push(p.replace(/\b\w+\b/g, function (w) { return Object.prototype.hasOwnProperty.call(d, w) ? d[w] : w; }));
    }
    return out.join('\n');
  }
  // 페이지의 스크립트에만 있는 같은 작품 폴더의 주소 (본문 링크에는 없는 것) = '다음 페이지' 버튼이 가는 곳. 하나로 모일 때만 믿음
  function scriptNext(doc, url) {
    try {
      var src = [].map.call(doc.querySelectorAll('script:not([src])'), function (x) { return x.textContent; }).join('\n') + '\n' +
        [].map.call(doc.querySelectorAll('[onerror],[onload],[onclick]'), function (x) { return (x.getAttribute('onerror') || '') + (x.getAttribute('onload') || '') + (x.getAttribute('onclick') || ''); }).join('\n');
      src += '\n' + unpackJs(src);
      var dir = workId(url), inDom = {}, got = {}, self = url.replace(/[?#].*$/, '').replace(/\.html?$/i, '');
      // 주소 조각에 '/'가 들어가는 사이트(360xs: …/book/427655/ssyaWm/CAZY….html)는 지금 페이지가 한 단계 아래 폴더로 보임 → 한 단계 위 폴더도 같은 작품으로
      var up = dir.replace(/[^\/]+\/$/, ''), upOk = (up.match(/\//g) || []).length >= 5; // https://host/a/b/ 처럼 폴더가 둘 이상일 때만
      var ok = function (u, wide) { var k = u.replace(/[?#].*$/, '').replace(/\.html?$/i, ''); return (u.indexOf(dir) === 0 || (wide && upOk && u.indexOf(up) === 0)) && !/\/$/.test(u) && k !== self && !/\.(js|css|png|jpe?g|gif|webp|php)(\?|$)/i.test(u); };
      // 1) 버튼이 실제로 가는 곳: 'location.href = 변수' 의 그 변수에 넣은 주소 (360xs: location.href = ___XSXSXS)
      var vm, vre = /location(?:\.href)?\s*=\s*([A-Za-z_$][\w$]*)\s*[;\n}]/g;
      while ((vm = vre.exec(src))) {
        if (doc === document) { try { var pw = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window, lv = pw[vm[1]]; if (typeof lv === 'string') { var lu = new URL(lv, url).href; if (ok(lu, true)) return lu; } } catch (e) { } } // 지금 열린 페이지면 스크립트가 만든 값을 바로
        var am = src.match(new RegExp('(?:^|[^\\w$.])' + vm[1].replace(/\$/g, '\\$') + "\\s*=\\s*['\"]([^'\"]+)['\"]"));
        if (am) { try { var vu = new URL(am[1], url).href; if (ok(vu, true)) return vu; } catch (e) { } }
      }
      [].forEach.call(doc.querySelectorAll('a[href]'), function (a) { try { inDom[new URL(a.getAttribute('href'), url).href.replace(/\.html?$/i, '')] = 1; } catch (e) { } });
      (src.match(/['"](?:https?:)?\/[^'"\s<>]+['"]/g) || []).forEach(function (s) {
        var u; try { u = new URL(s.slice(1, -1), url).href; } catch (e) { return; }
        var k = u.replace(/[?#].*$/, '').replace(/\.html?$/i, '');
        if (!ok(u) || inDom[k]) return;
        if (!got[k] || /\.html?$/i.test(u)) got[k] = u; // 같은 주소면 .html이 붙은 쪽
      });
      var ks = Object.keys(got);
      if (ks.length !== 1) console.warn('[novel-tr] 다음 페이지 주소를 스크립트에서 하나로 못 골랐어요:', url, ks.map(function (k) { return got[k]; }));
      return ks.length === 1 ? got[ks[0]] : null;
    } catch (e) { return null; }
  }
  // '이 화는 다음 페이지에 이어짐' 안내 (本章节未完结，点击下一页翻页继续阅读 등)
  var CONTRX = /本章[节節]?(未完|没完|沒完)|[点點]击下一[页頁]|下一[页頁](翻[页頁])?继续|翻[页頁]继续阅读|继续阅读下一[页頁]/;
  var PGRX = /\s*[(（【\[]?\s*第?\s*(\d{1,3})\s*(?:\/\s*(\d{1,3})\s*)?[页頁]\s*[)）】\]]?\s*$/;
  function pageOf(t) {
    var m = String(t || '').match(PGRX); if (!m) return null;
    var n = +m[1], M = m[2] ? +m[2] : 0; return n >= 1 && n <= 99 && (!M || M >= n) ? { n: n, m: M } : null;
  }
  // 페이지 자신이 보내는 것과 똑같은 요청 (파이어폭스 확장 안의 fetch는 확장이 보낸 요청으로 나가서, 클라우드플레어 확인을 통과한 뒤에도 막힘)
  // 페이지의 XMLHttpRequest를 빌려 씀: 주고받는 값이 글자와 숫자뿐이라 확장과 페이지 사이를 문제없이 오감
  function pageXhr(method, u, body, headers, binary) {
    return new Promise(function (res, rej) {
      var PX = null;
      try { if (typeof content !== 'undefined' && content && content.XMLHttpRequest) PX = content.XMLHttpRequest; } catch (e) { }
      try { if (!PX && typeof unsafeWindow !== 'undefined' && unsafeWindow && unsafeWindow.XMLHttpRequest) PX = unsafeWindow.XMLHttpRequest; } catch (e) { }
      if (!PX) PX = XMLHttpRequest;
      var x = new PX();
      x.open(method, u, true);
      if (binary) x.responseType = 'arraybuffer';
      x.timeout = 20000;
      Object.keys(headers || {}).forEach(function (k) { x.setRequestHeader(k, headers[k]); });
      x.onload = function () {
        var buf = null, txt = null;
        try { if (binary) { var rb = x.response; buf = new Uint8Array(new Uint8Array(rb)).buffer; } else txt = String(x.responseText); } catch (e) { return rej(e); }
        res({ status: x.status, response: buf, responseText: txt, responseHeaders: String(x.getAllResponseHeaders() || '') });
      };
      x.onerror = function () { rej(new Error('요청 실패')); };
      x.ontimeout = function () { rej(new Error('응답이 너무 오래 걸려요 (시간 초과)')); };
      x.send(body == null ? null : String(body));
    });
  }
  // 같은 사이트 주소는 브라우저가 직접 요청(쿠키·보안 헤더가 그대로 붙어 403으로 막히는 일이 적고 빠름), 실패하면 확장 요청으로
  async function sameFetch(u) {
    var ac = typeof AbortController === 'function' ? new AbortController() : null, tm = setTimeout(function () { ac && ac.abort(); }, 20000);
    try {
      var r = await fetch(u, { credentials: 'include', redirect: 'follow', signal: ac && ac.signal });
      return { status: r.status, response: await r.arrayBuffer(), responseHeaders: 'content-type: ' + (r.headers.get('content-type') || '') + '\ncf-mitigated: ' + (r.headers.get('cf-mitigated') || '') + '\nserver: ' + (r.headers.get('server') || '') };
    } finally { clearTimeout(tm); }
  }
  // 클라우드플레어 같은 '사람인지 확인' 화면으로 막힘: 사이트를 브라우저에서 직접 열어 확인을 통과해야 풀림 (숨은 창으로는 못 넘김)
  function isChallenge(r) {
    if (!r || (r.status !== 403 && r.status !== 503 && r.status !== 429)) return false;
    var h = r.responseHeaders || '';
    if (/cf-mitigated:\s*challenge/i.test(h)) return true;
    var t = ''; try { t = new TextDecoder().decode((r.response || new ArrayBuffer(0)).slice(0, 30000)); } catch (e) { }
    return /challenge-platform|cf-chl|cf_chl_opt|Just a moment\.\.\.|Enable JavaScript and cookies to continue|turnstile/i.test(t);
  }
  // 지금 탭과 같은 사이트 주소면 지금 탭의 주소 모양으로 (www가 붙고 안 붙고만 다르면 같은 사이트로 봄: 다른 모양으로 요청하면 쿠키가 안 붙어 클라우드플레어에 막힘)
  function sameUrl(u) {
    try {
      var x = new URL(u, location.href);
      if (x.origin === location.origin) return x.href;
      if (x.hostname.replace(/^www\./, '') === location.hostname.replace(/^www\./, '')) { x.protocol = location.protocol; x.host = location.host; return x.href; }
    } catch (e) { }
    return null;
  }
  async function getDoc(u) {
    var r = null, same = false, su = sameUrl(u);
    if (su) { same = true; u = su; }
    var r0 = null;
    if (same) { try { r = await pageXhr('GET', u, null, null, true); if (r.status < 200 || r.status >= 300) { r0 = r; r = null; } } catch (e) { r = null; } }
    if (same && !r) { try { r = await sameFetch(u); if (r.status < 200 || r.status >= 300) { r0 = r0 || r; r = null; } } catch (e) { r = null; } }
    if (!r) r = await gxhr({ method: 'GET', url: u, responseType: 'arraybuffer', timeout: 30000, headers: { Referer: location.href } });
    if (r.status < 200 || r.status >= 300) {
      var er = new Error('페이지 불러오기 실패 ' + r.status);
      if (isChallenge(r) || (r0 && isChallenge(r0))) er.cf = true;
      throw er;
    }
    var buf = r.response;
    var m = (r.responseHeaders || '').match(/content-type:[^\n]*charset=([\w-]+)/i), cs = m && m[1];
    if (!cs) {
      var head = new TextDecoder('windows-1252').decode(buf.slice(0, 4096));
      var mm = head.match(/charset=["']?([\w-]+)/i); cs = mm && mm[1];
    }
    var html;
    try { html = new TextDecoder(cs || 'utf-8').decode(buf); } catch (e) { html = new TextDecoder().decode(buf); }
    return new DOMParser().parseFromString(html, 'text/html');
  }

