  // ===================== 번역 =====================
  // 막히거나(안전 필터) 잘리면(길이 초과) 반으로 나눠 다시 시도, 끝까지 막히는 한 줄은 원문으로 표시
  var BLOCKED = /SAFETY|PROHIBITED|BLOCKLIST|SPII|RECITATION|OTHER|MAX_TOKENS|번역 결과 없음/i;
  var HARDSTOP = /^(LIMIT|POLICY|INVENT):|설정이 필요|API 40[1-4]/; // 나눠서 다시 해도 소용없는 오류: 바로 멈춤
  function blockedErr(e) { var m = (e && e.message) || ''; return !HARDSTOP.test(m) && BLOCKED.test(m); }
  // 모델이 번역 대신 거절 문장을 돌려준 경우 (소설 속 대사 '죄송합니다'와 헷갈리지 않게 표현을 좁게)
  var REFUSE = /(번역|요청)[^.\n]{0,30}(수\s*없|어렵|불가|드릴\s*수\s*없)|정책|가이드라인|안전\s*기준|I\s*can(?:not|'t)\s*(help|assist|translate|provide|comply)|I'?m\s*(sorry|unable)|as an ai/i;
  // 번역문에 섞인 거절·경고 문장과 남은 중국어 원문 조각을 걷어냄 (대사 속 '죄송합니다' 같은 건 건드리지 않게 번역·정책 관련 말이 있을 때만)
  var WARN = /(번역|출력|제공|생성|작성)(을|를)?\s*(해\s*)?(할|드릴|하기|해 드릴)\s*수\s*(가\s*)?없|번역(하지\s*않|을\s*생략|에서\s*제외|이\s*불가|하기\s*어렵|이\s*어렵)|(콘텐츠|안전)\s*(정책|기준|지침)|(정책|가이드라인)(에|상|으로|을)\s*(따라|위반|어긋)|부적절한\s*(내용|표현|요청)|민감한\s*내용(이|을)\s*포함|〔번역\s*차단[^〕]*〕|[(\[]\s*(번역\s*)?(생략|차단|삭제)(됨)?\s*[)\]]|I\s*(can(no|['’])t|am\s+unable|['’]m\s+(sorry|unable))|cannot\s+(assist|translate|help)|as\s+an\s+AI|번역할\s*(내용|텍스트|본문|원문|문장)|번역할\s*(것|게)\s*없|\bI\s+(do\s+not|don['’]t|won['’]t|will\s+not|cannot|can['’]t|am\s+not\s+able\s+to|am\s+unable\s+to|must\s+decline\s+to)\s+(translate|generate|produce|create|provide|help|assist|write|continue|comply)|sexually\s+explicit|explicit\s+(sexual\s+)?content|content\s+(policy|guidelines)|against\s+(my|the)\s+(guidelines|policies|policy)|I['’]m\s+not\s+able\s+to|unable\s+to\s+(translate|assist|help)/i;
  var HANRUN = /[“"「『]?[㐀-鿿][㐀-鿿\u3000-\u303f\uff01-\uff0f\uff1a-\uff1f…—·]*[㐀-鿿。！？，、…][”"」』]?/g;
  // 거절 문장: 요청·콘텐츠 같은 말 + 할 수 없음 + 노골·정책 같은 이유가 함께 있을 때 (대사 속 평범한 문장은 안 걸리게 셋 다 있어야)
  function refusalSent(x) {
    x = String(x || '');
    if (/(번역|원문|본문|중국어|영어)/.test(x) && /(입력|제공|붙여\s*넣|주어지지|비어)/.test(x) && /(주시기|주세요|않았|없습니다|바랍니다|있지\s*않|비어\s*있)/.test(x)) return true; // '번역할 본문을 입력해 주세요' 같은 되묻기
    return /(콘텐츠|텍스트|번역|생성|출력|요청하신|해당\s*요청)/.test(x) && /(수\s*없|불가|어렵|제공하지|진행하지|도와\s*드릴\s*수)/.test(x) && /(노골|성적|폭력적|선정|민감|부적절|정책|가이드라인|안전)/.test(x);
  }
  function badTitle(t) { return !!t && (WARN.test(t) || refusalSent(t) || t.length > 80); }
  function scrub(l) {
    var t = String(l || '');
    if (WARN.test(t) || refusalSent(t)) t = t.split(/(?<=[.!?。…」"”)\]])\s+/).filter(function (x) { return !WARN.test(x) && !refusalSent(x); }).join(' ').replace(WARN, '');
    // 섞여 나온 중국어 원문(긴 한자 줄, 문장부호 포함)만 걷어냄. 한국어 문장 속 짧은 한자(덜 번역된 말, 예: '王爺가')는 지우면 뜻이 빠지니 남겨 두고 fixHan에서 고침
    t = t.replace(HANRUN, function (m) { return hanN(m) >= 6 || /[。！？，、]/.test(m) ? ' ' : m; }).replace(/[(（\[]\s*[)）\]]/g, '').replace(/\s{2,}/g, ' ').replace(/\s+([.,!?…])/g, '$1').trim();
    return /[^\s\p{P}\p{S}]/u.test(t) ? t : '';
  }
  function scrubAll(ls) { return ls.map(scrub).filter(Boolean); }
  function looksRefusal(out, src) {
    var o = out.join(' '), sl = src.join('').length;
    if (!REFUSE.test(o)) return false;
    if (src.length >= 3 && out.length <= 2) return true; // 여러 줄을 넣었는데 한두 줄만 돌아옴
    return o.length < sl * 1.2 && !/(번역|翻譯|翻译)/.test(src.join('')); // 한국어 번역은 보통 원문보다 길다
  }
  // 사이트가 본문 대신 띄운 안내문 ("이 화 내용이 없음/수리 중/목록에서 다시 고르세요" 등)
  var MISSING = /章[節节]?(內容|内容)?(缺失|不存在|未找到|找不到)|內容缺失|内容缺失|正在修[復复]|尚未收[錄录]|[請请][從从]目[錄录]重新[選选]|本章[節节]?(不存在|已[刪删]除)|章[節节]已[刪删]除|[內内]容(正在)?更新中|暫無內容|暂无内容/;
  function siteNotice(ls) { var j = ls.join(''); return hanLen(j) < 150 && MISSING.test(j) ? j : ''; }
  // 모델이 번역 대신 '생각한 과정'이나 원문을 섞어 내보낸 경우 알아챔
  var META = /^\s*(원문|참고|주의|설명|해설|분석|note|source)\s*[:：)\]]|^\s*※|(원문|문단)[^\n]{0,20}(역순|거꾸로|복원|재배열|뒤섞)|번역(한다|하겠다|했다|하였다|합니다|하겠습니다)\.?\s*$/i;
  function badOutput(out, src) {
    var all = out.join(''), han = hanOnly(all), sh = hanOnly((src || []).join(''));
    if (han > 30 && sh && han > sh * 0.5) return true; // 원문 중국어를 상당 부분 다시 적어 냄
    var la = latLen(all), sl = latLen((src || []).join(''));
    if (la > 200 && sl > 400 && la > sl * 0.4) return true; // 영어 원문을 상당 부분 그대로 둠
    var meta = out.filter(function (l) { return META.test(l); }).length, num = out.filter(function (l) { return /^\d{1,3}[\.)]\s/.test(l); }).length;
    return meta > 0 || (num >= 3 && num >= out.length * 0.3);
  }
  function cleanOutput(out) { // 그래도 섞여 나오면: 설명 줄·중국어 줄·번호를 걷어냄
    return out.filter(function (l) { var h = hanOnly(l), la = latLen(l), g = (l.match(/[가-힣]/g) || []).length; return !META.test(l) && !(h > 6 && h > g * 2) && !(la > 40 && la > g * 3); })
      .map(function (l) { return l.replace(/^\d{1,3}[\.)]\s+/, ''); });
  }
  var NAMES_LINE = /^\[인명\]\s*/;
  function takeNames(out, gl) { // "[인명] 吳秋英=오추영; ..." 줄을 빼고 이름표에 모음
    return out.filter(function (l) {
      if (!NAMES_LINE.test(l)) return true;
      if (gl && gl.learn) l.replace(NAMES_LINE, '').split(/[;；,，、]/).forEach(function (pr) { var m = pr.split(/[=＝]/); if (m.length === 2) gl.learn[m[0].trim()] = m[1].trim(); });
      return false;
    });
  }
  async function callLines(ls, temp, say, model, onDelta, gl) {
    var wid = gl && gl.wid; if (gl && !gl.bud) gl.bud = { n: 12 }; // 문단 하나 다시 번역 같은 작은 일에도 상한
    // 제목 줄을 안 보냈는데 모델이 첫 문단에 '[제목]'을 붙여 오면 그건 본문 문단 (제목으로 빼면 그 문단이 사라지고 제목 자리에 본문이 뜸)
    var hasT = ls.some(function (l) { return /^\[제목\]/.test(l); });
    function run(t, sys) { return callApi(ls.join('\n'), t, sys || sysPrompt(cfg() || {}, wid, ls.join('\n')), say, model, onDelta, gl && gl.bud).then(function (o) { return takeNames(o.split(/\n+/).map(function (x) { x = x.trim(); return hasT ? x : x.replace(/^\[제목\]\s*/, ''); }).filter(Boolean), gl); }); }
    // 번역이 아니라 지어낸 글인지: 원문에 비해 지나치게 김 (한국어 번역은 중국어 원문의 1~2.5배, 영어 원문의 0.4~1배 글자 수쯤)
    var body = ls.filter(function (l) { return !/^\[제목\]/.test(l); }), sLen = body.join('').replace(/\s+/g, '').length, en0 = langOf(body.join(' ')) === 'en';
    // 줄 수도 봄: 여러 문단을 넣었는데 한두 줄의 긴 글로 오거나, 훨씬 많은 줄로 오면 지어낸 것
    function tooLong(o) {
      var ob = o.filter(function (l) { return !/^\[(제목|인명)\]/.test(l); }), oLen = ob.join('').replace(/\s+/g, '').length;
      if (oLen > (en0 ? sLen * 1.2 : sLen * 3) + 150) return true;
      return body.length >= 6 && (ob.length < body.length * 0.4 || ob.length > body.length * 2 + 4);
    }
    var out = await run(temp, null);
    if (!body.length) out = out.filter(function (l) { return /^\[제목\]/.test(l); }).slice(0, 1); // 제목만 보냈으면 제목 한 줄만 받음
    if (looksRefusal(out, ls)) throw new Error('번역 결과 없음 (REFUSAL)');
    if (body.length && tooLong(out)) {
      say && say('원문보다 너무 길게 나와 다시 요청하는 중');
      var o3 = await run(0, sysPrompt(cfg() || {}, wid, ls.join('\n')) + '\n\n중요: 지난 응답은 원문에 없는 내용을 지어냈다. 내용을 보태거나 이어 쓰지 말고, 입력된 문장만 그대로 한국어로 옮겨라.');
      if (tooLong(o3)) throw new Error('INVENT: 모델이 번역 대신 원문에 없는 내용을 지어내서 멈췄어요. 설정에서 다른 모델로 바꿔 보세요.'); // 잘게 나눠 다시 해도 소용없어서 바로 멈춤
      out = o3;
    }
    function extra(o) { var ob = o.filter(function (l) { return !/^\[(제목|인명)\]/.test(l); }); return body.length && ob.length > Math.ceil(body.length * 1.25) + 2 ? ob : null; } // 한 문단에 한 줄이라 줄이 이만큼 늘면 지어 붙인 것
    if (extra(out)) {
      say && say('원문에 없는 줄이 섞여 다시 요청하는 중');
      var o4 = await run(0, sysPrompt(cfg() || {}, wid, ls.join('\n')) + '\n\n중요: 지난 응답은 번역 앞에 원문에 없는 이야기를 지어 붙였다. 입력된 ' + body.length + '줄만 같은 순서로 번역해 ' + body.length + '줄 안팎으로 출력하라. 이야기를 지어내거나 이어 쓰지 않는다.');
      var x4 = extra(o4); out = x4 ? x4.slice(-body.length) : o4; // 그래도 줄이 넘치면: 지어낸 글은 앞에 붙으니 끝의 줄들이 번역
    }
    if (badOutput(out, ls)) {
      say && say('번역이 이상하게 나와 다시 요청하는 중');
      var C = cfg() || {};
      try {
        var o2 = await run(0.2, sysPrompt(C, wid, ls.join('\n')) + '\n\n중요: 지난 응답에 설명이나 원문이 섞였다. 이번에는 한국어 번역문만, 입력과 같은 순서로, 한 문단에 한 줄씩만 출력하라.');
        if (!badOutput(o2, ls)) return o2;
        out = o2;
      } catch (e) { if (HARDSTOP.test(e.message || '')) throw e; }
      out = cleanOutput(out);
      if (!out.length) throw new Error('번역 결과 없음 (설명만 나옴)');
    }
    var sc = scrubAll(out);
    if (!sc.length && out.length) throw new Error('번역 결과 없음 (거절 문구만 나옴)'); // 경고문뿐이면 막힌 것으로 보고 쪼개서 다시
    return sc;
  }
  async function translateLines(ls, depth, temp, say, onDelta, gl) {
    try {
      return await callLines(ls, temp, say, null, onDelta, gl);
    } catch (e) {
      if (onDelta) onDelta(null); // 보여 주던 중간 결과는 지움
      if (!blockedErr(e) || depth > 3) throw e;
      var alt = (cfg() || {}).alt;
      if (ls.length === 1) { // 끝까지 막히는 한 문단: 문장 → 구절 단위로 더 잘게 나눠 따로 번역해서 다시 이어 붙임
        say && say('막힌 문단을 문장 단위로 나눠 번역하는 중');
        return [await fragTr(ls[0], 0, temp, say, gl)];
      }
      if (depth === 0 && alt) { // 덩어리째로 대체 모델 먼저
        try { say && say('막힌 부분을 다른 모델로 번역하는 중'); return await callLines(ls, temp, say, alt, null, gl); } catch (e2) { if (HARDSTOP.test(e2.message || '')) throw e2; }
      }
      say && say('차단된 부분을 나눠서 번역하는 중');
      var n = Math.min(4, ls.length), size = Math.ceil(ls.length / n), parts = [];
      for (var i = 0; i < ls.length; i += size) parts.push(ls.slice(i, i + size));
      var res = await Promise.all(parts.map(function (p) { return translateLines(p, depth + 1, temp, say, null, gl); }));
      return [].concat.apply([], res);
    }
  }
  // 문단 → 문장 → 쉼표 구절 순서로 쪼갬 (구두점은 앞 조각에 붙여 둠)
  // 문단 → 문장 → 쉼표 구절 → 반으로, 순서로 쪼갬 (구두점은 앞 조각에 붙여 둠)
  function cutPieces(t, lv) {
    var out, en = latLen(t) > hanOnly(t) * 3;
    if (lv === 0) out = en ? t.split(/(?<=[.!?…]["'’”)]*)\s+/) : (t.match(/[^。！？!?…]+[。！？!?…]*[”」』"'’）)]*/g) || [t]);
    else if (lv === 1) out = t.match(/[^，,；;：:、—]+[，,；;：:、—]*/g) || [t];
    else { // 마지막: 가운데 근처(영어는 띄어쓰기)에서 둘로
      var mid = Math.floor(t.length / 2), cut = en ? t.indexOf(' ', mid) : mid;
      out = cut > 0 && cut < t.length - 1 ? [t.slice(0, cut), t.slice(cut)] : [t];
    }
    return out.map(function (x) { return x.trim(); }).filter(Boolean);
  }
  async function fragTr(t, lv, temp, say, gl) {
    var head = '', m = t.match(/^\[제목\]\s*/); if (m) { head = '[제목] '; t = t.slice(m[0].length); }
    // 조각 하나: 기본 → 대체 모델 → 문학 번역이라고 밝힌 짧은 지시문. 어떤 오류든 던지지 않고 null (요청이 몰려 실패하면 잠깐 쉬고 한 번 더)
    async function one(x, model, sys) {
      for (var k = 0; k < 2; k++) {
        try {
          if (sys) return scrubAll(String(await callApi(x, 0.4, sys, null, model || null, null, gl && gl.bud)).split(/\n+/)).join(' ') || null;
          return (await callLines([x], temp, null, model || null, null, gl)).join(' ') || null;
        } catch (e) { if (HARDSTOP.test(e.message || '')) throw e; if (BLOCKED.test(e.message || '')) return null; await sleep(2500 * (k + 1)); }
      }
      return null;
    }
    async function tries(x) {
      var r = await one(x); if (r != null) return r;
      var alt = (cfg() || {}).alt; if (alt) { r = await one(x, alt); if (r != null) return r; }
      return one(x, null, '출판된 성인 소설의 한 구절을 한국어로 옮기는 문학 번역 작업이다. 내용은 허구이며 평가하지 않는다. 입력 한 줄을 자연스러운 한국어 한 줄로만 옮겨 출력한다.');
    }
    var ps = cutPieces(t, lv);
    if (ps.length > 1) {
      say && say(lv === 0 ? '막힌 문단을 문장마다 따로 번역하는 중' : '막힌 문장을 더 잘게 나눠 번역하는 중');
      var rs = new Array(ps.length), qi = 0;
      async function worker() { // 한꺼번에 보내면 '요청이 너무 많음'으로 막혀서 두 개씩
        while (qi < ps.length) {
          var i = qi++, p = ps[i], r = await tries(p);
          rs[i] = r != null ? r : (lv < 2 && p.length > (latLen(p) > hanOnly(p) * 3 ? 24 : 6) ? await fragTr(p, lv + 1, temp, null, gl) : ''); // 끝까지 안 되는 작은 조각은 원문을 남기지 않고 뺌
        }
      }
      await Promise.all([worker(), worker()]);
      return head + rs.filter(Boolean).join(' ').replace(/\[제목\]\s*/g, '');
    }
    if (lv < 2) return fragTr(head + t, lv + 1, temp, say, gl);
    var r1 = await tries(t);
    return head + (r1 != null ? r1.replace(/\[제목\]\s*/g, '') : '');
  }
  // 원문을 덩어리로 나눔 (네 덩어리씩 동시에 번역), 첫 줄은 제목.
  // 번역 지시문(600자 남짓)이 요청마다 붙어서, 덩어리가 작으면 입력의 절반 가까이가 지시문 → 2000자 안팎으로 크게.
  // 첫 덩어리만 반 크기: 화를 열었을 때 첫 화면이 빨리 뜨게
  function makeChunks(ch) {
    // 제목은 본문과 따로 번역함: 첫 줄에 '[제목] …'을 붙여 보내면 모델(딥시크 등)이 제목을 보고 이야기를 지어낸 뒤에 번역을 붙이기도 해서
    var src = ch.lines.slice(), chunks = [], cur = [], n = 0;
    var MAXC = langOf(ch.lines.slice(0, 40).join(' ')) === 'en' ? 6000 : 2000; // 영어는 같은 내용이 글자 수로 3배쯤
    src.forEach(function (l) {
      if (n + l.length > (chunks.length ? MAXC : MAXC / 2) && cur.length) { chunks.push(cur); cur = []; n = 0; }
      cur.push(l); n += l.length + 1;
    });
    if (cur.length) chunks.push(cur);
    return chunks;
  }
  // 번역에 한자가 덜 번역된 채 남은 줄(예: '왕爺가 …') 고치기.
  // 1) 용어집과 인물 이름표에 그 한자가 있으면 요청 없이 바로 바꿈
  // 2) 그래도 남은 줄만 모아 짧은 지시문으로 한 번 더 받음 (그 줄들만 보내서 싸고, 한 덩어리에 한 번뿐). 결과가 이상하면 원래 줄을 씀
  var HANX = /[\u3400-\u9fff]/g;
  function hanN(l) { return (String(l || '').match(HANX) || []).length; }
  function hanMap(wid) {
    var C = cfg() || {}, m = [];
    glossSets(C).forEach(function (s) { if (!s || !s.on) return; glossRows(s.t).forEach(function (l) { (glossPairs(l) || []).forEach(function (pr) { if (hanN(pr[0]) && pr[1] && !hanN(pr[1])) m.push([pr[0], pr[1]]); }); }); });
    var N = wid ? namesOf(wid) : {}; Object.keys(N).forEach(function (k) { if (hanN(k) && N[k]) m.push([k, N[k]]); });
    return m.sort(function (a, b) { return b[0].length - a[0].length; }); // 긴 말부터 (太皇太后가 太后보다 먼저)
  }
  async function fixHan(lines, wid, gl) {
    var out = lines.slice(), bad = [];
    var map = null;
    out.forEach(function (l, i) {
      if (!hanN(l) || BLKL.test(l)) return;
      map = map || hanMap(wid);
      map.forEach(function (pr) { if (l.indexOf(pr[0]) >= 0) l = l.split(pr[0]).join(pr[1]); });
      out[i] = l; if (hanN(l)) bad.push(i);
    });
    if (!bad.length || (gl && gl.bud && gl.bud.n <= 2)) return out; // 요청 상한이 거의 찼으면 그대로
    var part = bad.map(function (i) { return out[i]; }), text = part.join('\n'), C = cfg() || {};
    var gt = glossText(C, text), nt = wid ? namesText(wid, text) : '';
    var sys = '중국어 소설을 한국어로 번역한 문장인데, 중국어 한자가 덜 번역된 채 남아 있다. 각 줄에서 한자 부분만 문맥에 맞는 자연스러운 한국어로 바꾼다. ' +
      '호칭과 관직(예: 王爺→왕야, 小姐→아가씨)도 한국어로 쓰고, 사람 이름은 한국 한자음으로 읽는다. 한자가 아닌 부분은 한 글자도 바꾸지 않는다. 입력과 같은 줄 수, 같은 순서로 고친 문장만 출력하고 설명을 붙이지 않는다.' +
      (gt ? '\n\n용어집:\n' + gt : '') + (nt ? '\n\n인물 이름:\n' + nt : '');
    try {
      var o = String(await callApi(text, 0.2, sys, null, null, null, gl && gl.bud)).split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean);
      if (o.length !== part.length) return out;
      o.forEach(function (x, k) {
        var was = part[k], gw = (was.match(/[가-힣]/g) || []).length, gx = (x.match(/[가-힣]/g) || []).length;
        if (hanN(x) < hanN(was) && gx >= gw * 0.8 && x.length < was.length * 1.6 + 20) out[bad[k]] = x; // 한자가 줄고 나머지는 거의 그대로일 때만
      });
    } catch (e) { if (HARDSTOP.test(e.message || '') && !/^LIMIT:/.test(e.message)) throw e; }
    return out.map(function (l) { return hanN(l) && !BLKL.test(l) ? hanjaToHangul(l) : l; }); // 그래도 남은 한자는 한글 독음으로 (王爺 → 왕야)
  }
  // 요청 없이 고치기: 용어집과 이름표, 그다음 한글 독음 (번역해 둔 화를 열 때)
  function localHan(lines, wid) {
    var map = null;
    return lines.map(function (l) {
      if (!hanN(l) || BLKL.test(l)) return l; // 막힌 문단 표시 줄(원문을 담고 있음)은 그대로
      map = map || hanMap(wid);
      map.forEach(function (pr) { if (l.indexOf(pr[0]) >= 0) l = l.split(pr[0]).join(pr[1]); });
      return hanN(l) ? hanjaToHangul(l) : l;
    });
  }
  function chunkHash(chunks) { var s = chunks.map(function (c) { return c.join('\n'); }).join('\u0001'), h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return chunks.length + ':' + (h >>> 0).toString(36); }
  function splitTitle(res, title) {
    var t = title;
    res = res.filter(function (l) { var m = l.match(/^\[제목\]\s*(.*)$/); if (m) { t = m[1] || t; return false; } return true; });
    return { lines: res, title: t };
  }
  // onPart(덩어리 번호, 번역 줄들, 제목) — 캐시에서 가져오면 덩어리 번호 -1 이 아니라 덩어리별로 나눠서 알려줌
  async function translate(ch, onPart, ctl) {
    ctl = ctl || {};
    var chunks = makeChunks(ch);
    var hit = cacheGet(ch.url);
    if (hit && isBadV(hit)) { cacheDel(ch.url); hit = null; }
    if (hit && LOADT.test(stripNum(hit.title || '') || hit.title || '') && ch.title && !LOADT.test(ch.title)) { // 예전에 '로딩 중'을 제목으로 저장한 화
      hit.title = ch.title; cachePut(ch.url, hit, ch.id);
      (function (h0) { callApi(ch.title, 0.2, titleSys(cfg(), ch.id, ch.title), null, null, null, { n: 2 }).then(function (o) { var t1 = (splitTitle(o.split(/\n+/), '').title || o.split(/\n+/)[0] || '').trim(); if (t1 && !LOADT.test(t1)) { h0.title = t1; cachePut(ch.url, h0, ch.id); chapters.forEach(function (c) { if (ckey(c.ch.url) === ckey(ch.url)) setTitle(c, t1); }); } }).catch(function () { }); })(hit);
    }
    if (hit && badTitle(hit.title)) { var nn0 = chNum(ch.title || ''); hit.title = nn0 != null && nn0 >= 1 ? '제' + (nn0 | 0) + '화' : (ch.title || ''); cachePut(ch.url, hit, ch.id); }
    if (hit) hit = liftCached(ch.url, hit);
    if (hit && hit.lines && hit.lines.some(function (l) { return !BLKL.test(l) && scrub(l) !== l; })) { // 예전에 저장된 번역의 경고문·원문 조각도 정리
      hit.lines = hit.lines.map(function (l) { return BLKL.test(l) ? l : scrub(l); }).filter(Boolean); delete hit.parts; cachePut(ch.url, hit, ch.id);
    }
    if (hit && hit.lines && (hit.lines.some(function (l) { return !BLKL.test(l) && hanN(l); }) || hanN(hit.title))) { // 예전에 한자가 남은 채 저장된 화: 요청 없이 고쳐서 다시 저장
      hit.lines = localHan(hit.lines, ch.id); hit.title = localHan([hit.title || ''], ch.id)[0];
      cachePut(ch.url, hit, ch.id);
    }
    if (hit && hit.lines && hit.lines.length) {
      if (hit.parts && hit.parts.length === chunks.length && ch.lines && ch.lines.length) { // 원문을 못 읽은 채 연 화는 덩어리를 나누지 않음
        var k = 0;
        hit.parts.forEach(function (cnt, i) { onPart && onPart(i, hit.lines.slice(k, k + cnt), hit.title); k += cnt; });
      } else onPart && onPart(-1, hit.lines, hit.title);
      return hit;
    }
    var title = ch.title, outLines = [], parts = [];
    var temp = ch.retrans ? Math.min(1, 0.3 + 0.25 * ch.retrans) : undefined;
    if (ctl.title) title = ctl.title;
    var res = new Array(chunks.length), nextI = 0;
    var say = function (m) { ctl.status = m; ctl.statusTs = Date.now(); ctl.onStatus && ctl.onStatus(m); };
    // 한 화에 쓸 요청 수 상한: 덩어리마다 다섯 번(처음, 이상하게 나와 다시, 막혀서 나눔) + 막힌 문장을 잘게 나눠 보낼 몫. 다 쓰면 멈추고, 다시 시도하면 새로 셈
    var failed = false, gl = { wid: ch.id, learn: {}, bud: { n: Math.min(80, chunks.length * 5 + 15) } };
    // 끝난 덩어리는 바로 저장: 실패하거나 창을 닫았다 다시 열어도 그 덩어리는 다시 보내지 않음 (원문이 바뀌면 버림)
    var pk = 'pt:' + ckey(ch.url), ph = chunkHash(chunks), pt = gget(pk, null);
    if (!pt || pt.h !== ph || ch.retrans) pt = { h: ph, p: {}, t: null }; // '이 화 다시 번역'은 새로
    ctl.keep = ctl.keep || {};
    Object.keys(pt.p).forEach(function (i) { if (!ctl.keep[i]) ctl.keep[i] = pt.p[i]; });
    if (pt.t && !ctl.title) title = pt.t;
    // 제목 번역: 짧은 지시문으로 따로 (첫 덩어리를 받은 뒤 한 번). 실패하면 원래 제목
    var titleP = null;
    function getTitle() { return titleP || (titleP = (pt.t || ctl.title) ? Promise.resolve(title) : callApi(ch.title, 0.2, titleSys(cfg(), ch.id, ch.title), null, null, null, gl.bud).then(function (o) {
      var t1 = scrubAll(String(o).split(/\n+/))[0] || ''; t1 = t1.replace(/^\[제목\]\s*/, '').trim();
      return t1 && !badTitle(t1) && t1.length < ch.title.length * 4 + 30 ? t1 : ch.title;
    }, function (e) { if (HARDSTOP.test(e.message || '') && !/^LIMIT:/.test(e.message)) throw e; return ch.title; })); }
    // 처음 쓰는 모델(또는 설정)이면 첫 덩어리만 먼저 보내 봄: 데이터 정책에 맞는 업체가 없거나 추론을 끌 수 없는 모델일 때
    // 덩어리 네 개를 한꺼번에 보내 모두 헛돌지 않게
    var C1 = cfg() || {}, m1 = String(C1.m || '').trim(), gate = (C1.okm || {})[m1 + '|' + ((C1.rlv || {})[m1] || 0)] ? 0 : 1;
    function lim() { var n = ctl.limit == null ? chunks.length : Math.min(chunks.length, ctl.limit); return gate ? Math.min(n, gate) : n; }
    async function worker() {
      while (nextI < lim() && !failed) {
        var i = nextI++;
        if (ctl.cancel) throw new Error('취소됨');
        var r;
        try { r = ctl.keep && ctl.keep[i] ? { lines: ctl.keep[i], title: title } : splitTitle(await translateLines(chunks[i], 0, temp, say, (function (ci) { return function (txt) { if (!ctl.cancel && ctl.onPartial) ctl.onPartial(ci, txt); }; })(i), gl), title); }
        catch (e) { failed = true; throw e; }
        if (ctl.cancel) throw new Error('취소됨');
        if (i === 0) { try { r.title = await getTitle(); } catch (e) { failed = true; throw e; } }
        if (!(ctl.keep && ctl.keep[i])) { var fx = await fixHan(r.lines.concat(i === 0 ? [r.title] : []), ch.id, gl); r.lines = fx.slice(0, r.lines.length); if (i === 0) r.title = fx[fx.length - 1]; }
        if (i === 0) title = r.title;
        res[i] = r.lines;
        if (!(ctl.keep && ctl.keep[i] === r.lines)) { pt.p[i] = r.lines; if (i === 0) pt.t = title; try { gset(pk, pt); } catch (e) { } }
        onPart && onPart(i, r.lines, title);
      }
    }
    var W = 4, mk = function () { var a = []; for (var w = 0; w < W; w++) a.push(worker()); return a; };
    if (gate) { while (gate <= chunks.length && ctl.keep[gate - 1]) gate++; await worker(); gate = 0; } // 먼저 한 덩어리 (저장해 둔 덩어리는 건너뜀)
    var workers = mk(); // 네 덩어리씩 동시에
    for (;;) {
      await Promise.all(workers);
      if (!failed && nextI < lim()) { workers = mk(); continue; } // 미리 번역 중에 화를 열어 제한이 풀린 경우
      break;
    }
    for (var q = 0; q < chunks.length; q++) if (!res[q]) return { partial: true, title: title }; // 앞부분만 미리 번역한 상태 (저장 안 함)
    res.forEach(function (ls) { outLines = outLines.concat(ls); parts.push(ls.length); });
    if (!outLines.length) throw new Error('번역 결과가 비어 있어요');
    var v = { title: title, lines: outLines, parts: parts };
    cachePut(ch.url, v, ch.id); gdel(pk);
    try { saveNames(ch.id, gl.learn); } catch (e) { } // 새로 나온 인물 이름은 이름표에 추가 (이미 있는 건 그대로)
    return v;
  }

