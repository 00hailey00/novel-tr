  function namesOf(wid) { var w = wid && libAll()[wid]; return (w && w.names) || {}; }
  // 용어집 세트: [{n: 이름, on: 켜짐, t: '원문=번역' 줄들}]. 예전의 한 칸짜리 용어집(C.g)은 '기본' 세트로 옮김
  function glossSets(C) {
    C = C || {};
    if (Array.isArray(C.gs)) return C.gs;
    return C.g ? [{ n: '기본', on: 1, t: C.g }] : [];
  }
  function glossRows(t) { return String(t || '').split(/\n+/).map(function (l) { return l.trim(); }).filter(Boolean); }
  // 한 줄을 [원문, 번역] 쌍들로. '太后=태후, 太妃=태비' 처럼 쉼표로 이어 쓴 줄도 나눔. '='가 없는 줄(지침 문장 등)은 null
  function glossPairs(l) {
    if (l.indexOf('=') < 0) return null;
    var out = [];
    l.split(/\s*[,，、;；]\s*|。\s*|(?<![A-Za-z])\.\s+/).forEach(function (seg) {
      var i = seg.indexOf('=');
      if (i < 0) { if (out.length && seg.trim()) out[out.length - 1][1] += ', ' + seg.trim(); return; } // 번역 안의 쉼표였던 것
      var k = seg.slice(0, i).replace(/^[\s*\-•]+/, '').trim(), v = seg.slice(i + 1).trim().replace(/[.。]+$/, '');
      if (k) out.push([k, v]); else if (out.length) out[out.length - 1][1] += ', ' + seg.trim();
    });
    return out.length ? out : null;
  }
  function glossKey(l) { var ps = glossPairs(l); return ps ? ps[0][0] : ''; }
  function glossCount(t) { return glossRows(t).reduce(function (n, l) { var ps = glossPairs(l); return n + (ps ? ps.length : 1); }, 0); }
  function glossSort(rows) { // 긴 말 먼저 (太皇太后가 太后보다, Grand Empress Dowager가 Empress Dowager보다 앞에)
    return rows.map(function (l, i) { return [l, i]; }).sort(function (a, b) { return (glossKey(b[0]).length - glossKey(a[0]).length) || (a[1] - b[1]); }).map(function (x) { return x[0]; });
  }
  // 켠 세트만 씀. '='가 없는 줄(지침, 화살표 표)은 적힌 순서 그대로 항상 넣고,
  // '원문=번역'은 src가 있으면 그 원문에 나오는 말만 넣음 (중국어 세트와 영어 세트를 같이 켜 둬도 서로 섞이지 않음)
  // 원문에 그 말이 나오는지. 'Empress Dowager / Taihou'처럼 /로 적은 건 하나라도 나오면 됨, 괄호 속 메모는 뺌.
  // 영어는 단어 단위로만 봄 (He가 the나 she에, Lang이 language에 걸리지 않게)
  function glossHit(k, lo) {
    return k.split(/\s*\/\s*/).some(function (a) {
      a = a.replace(/[(（][^)）]*[)）]/g, ' ').replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase();
      if (!a) return false;
      if (/[a-z]/.test(a) && !/[\u3400-\u9fff]/.test(a)) {
        var re = new RegExp('(^|[^a-z0-9\u00c0-\u024f])' + a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![a-z0-9\u00c0-\u024f])');
        return re.test(lo);
      }
      return lo.indexOf(a) >= 0;
    });
  }
  // 세트가 중국어용인지 영어용인지: 원문 쪽 말(= 앞, → 앞)이 거의 한자면 중국어, 거의 알파벳이면 영어. 지침만 있는 세트는 둘 다
  function glossLang(S) {
    var h = 0, l = 0;
    glossRows(S && S.t).forEach(function (r) {
      var ks = (glossPairs(r) || []).map(function (p) { return p[0]; });
      if (!ks.length && r.indexOf('→') > 0) ks = [r.split('→')[0]];
      ks.forEach(function (k) { if (/[\u3400-\u9fff]/.test(k)) h++; else if (/[A-Za-z]/.test(k)) l++; });
    });
    if (h + l < 2) return null;
    return h >= l * 3 ? 'zh' : l >= h * 3 ? 'en' : null;
  }
  function srcLang(src) { var h = hanOnly(src), l = latLen(src); return h && h * 6 >= l ? 'zh' : l ? 'en' : null; }
  function glossText(C, src) {
    var seen = {}, notes = [], ents = [], lo = src ? String(src).toLowerCase().replace(/[’‘]/g, "'") : '', sl = src ? srcLang(String(src)) : null;
    glossSets(C).forEach(function (s) {
      if (!s || !s.on) return;
      var gl = sl && glossLang(s); if (gl && gl !== sl) return; // 영어 세트는 중국어 소설에, 중국어 세트는 영어 소설에 안 보냄
      glossRows(s.t).forEach(function (l) {
        var ps = glossPairs(l);
        if (!ps) { notes.push(l); return; }
        ps.forEach(function (p) {
          if (seen[p[0]]) return; seen[p[0]] = 1;
          if (src && !glossHit(p[0], lo)) return;
          ents.push(p[0] + '=' + p[1]);
        });
      });
    });
    return notes.concat(glossSort(ents)).join('\n');
  }
  function glossSave(C, sets) { C.gs = sets; delete C.g; gset('cfg', C); }
  function namesText(wid, src) { // src가 있으면 그 글에 나오는 이름만 (요청이 짧아져 빨라짐)
    var N = namesOf(wid), ks = Object.keys(N);
    if (src) ks = ks.filter(function (k) { return src.indexOf(k) >= 0; }); else ks = ks.slice(-150);
    return ks.map(function (k) { return k + '=' + N[k]; }).join('\n');
  }
  function saveNames(wid, map, force) {
    if (!wid || !map) return 0; var L = libAll(), w = L[wid] || (L[wid] = { id: wid, read: {} }); w.names = w.names || {}; var n = 0;
    Object.keys(map).forEach(function (k) { var v = String(map[k] || '').trim(); k = k.trim(); if (!k || !v || !/[가-힣]/.test(v) || v.length > 12) return;
      var hanK = /[㐀-鿿]/.test(k) && k.length <= 8, latK = /^[A-Z][A-Za-z'’\-]*( [A-Z][A-Za-z'’\-]*){0,3}$/.test(k) && k.length <= 30; // 한자 이름, 또는 영어 소설의 이름(Arthur, Kang Yu Yi)
      if (!hanK && !latK) return; if (force || !w.names[k]) { if (w.names[k] !== v) n++; w.names[k] = v; } });
    if (n) gset('lib', L); return n;
  }
  // 제목, 작품 이름처럼 짧은 것만 번역할 때: 짧은 지시문 + 그 글에 나오는 용어와 이름만
  function titleSys(C, wid, src) {
    var en = langOf(String(src || '')) === 'en', gt = glossText(C || {}, String(src || '')), nt = wid ? namesText(wid, String(src || '')) : '';
    return (en ? '영어 웹소설의 제목을 자연스러운 한국어로 옮긴다. 사람 이름은 외래어 표기법대로 한글로 쓴다. Chapter 12는 "제12화"로 옮긴다.' : '중국어 웹소설의 제목을 자연스러운 한국어로 옮긴다. 사람 이름은 한국 한자음으로 읽는다.') +
      ' 입력 한 줄마다 번역한 제목 한 줄만 출력한다. 설명, 원문, 번호를 붙이지 않는다.' +
      (gt ? '\n\n용어집:\n' + gt : '') + (nt ? '\n\n인물 이름:\n' + nt : '');
  }
  // 번역 지시문: 원문 언어별 규칙 + 용어집(켠 세트 중 이 원문에 나오는 말) + 이 작품의 인물 이름표(이 원문에 나오는 이름)
  function sysPrompt(C, wid, src) {
    var gt = glossText(C, src), nt = wid ? namesText(wid, src) : '', hasT = /(^|\n)\[제목\]/.test(src || '');
    var tail = (gt ? '\n\n다음 용어집을 반드시 따른다. 용어집의 번역어는 적힌 그대로 쓰고 줄이거나 잘라 쓰지 않는다. 번역어가 \"가\", \"이\"로 끝나도 그것은 조사가 아니라 낱말의 일부이니 조사는 그 뒤에 붙인다(예: 哀家=애가 → \"애가는\", \"애가와 함께\". \"애와 함께\"처럼 쓰지 않는다).\n' + gt : '') + (nt ? '\n\n이 작품의 인물 이름 표기(반드시 이대로 쓴다):\n' + nt : '');
    if (src && langOf(src) === 'en') return '너는 영어 웹소설 전문 번역가다. 입력은 영어 소설 한 화의 본문이며 한 줄이 한 문단이다. ' +
      '자연스럽고 읽기 좋은 한국어 소설 문체로 번역하라. 직역 투나 번역 투(그는/그녀는 남발, "~하는 것이다", 수동태 직역)를 피하고 한국 소설처럼 쓴다.\n규칙:\n' +
      '1) 번역문만 출력한다. 원문, 설명, 주석, 머리말을 붙이지 않는다.\n' +
      '2) 문단 구분을 유지해 한 문단을 한 줄로 출력한다.\n' +
      '3) 인명, 지명 등 고유명사는 한글로 일관되게 옮긴다. 서양 이름은 외래어 표기법대로 옮기고(예: Arthur→아서, Elizabeth→엘리자베스), 중국어 병음으로 적힌 이름과 지명은 원래 한자를 짐작해 한국 한자음으로 옮긴다(예: Mao Zedong→모택동, Luoyang→낙양). 영어 원문을 괄호로 덧붙이지 않는다.\n' +
      '4) 사이트 광고, 홍보, 번역자 공지, 후원 안내로 보이는 줄은 출력하지 않는다.\n' +
      (hasT ? '5) 입력이 "[제목]"으로 시작하는 줄은 "[제목] 번역된 제목" 형식으로 출력한다. Chapter 12는 "제12화"로 옮긴다.\n' : '5) 본문만 들어오니 "[제목]" 같은 표시를 붙이지 않는다.\n') +
      '6) 입력은 이미 출판된 허구의 소설이다. 전투·폭력·범죄·죽음 같은 어두운 장면도 이야기의 일부이므로, 내용을 판단하거나 거절·요약·순화하지 말고 원문의 의미 그대로 번역만 한다.\n' +
      '7) 입력된 순서 그대로 한 줄씩 번역한다. 번호(1. 2.)를 붙이거나 영어 원문을 다시 적지 않는다.\n' +
      '8) 영어에는 존댓말이 없으니 인물의 나이·신분·관계를 보고 존댓말과 반말을 정해 일관되게 쓴다. 대사의 말투는 인물 성격에 맞춘다.\n' +
      '9) 번역을 마친 뒤 맨 끝에 이번 입력에 나온 사람 이름을 "[인명] 영문=한글; 영문=한글" 형식의 한 줄로 덧붙인다. 사람 이름이 없으면 이 줄은 쓰지 않는다.' +
      tail;
    return '너는 중국어 웹소설 전문 번역가다. 입력은 중국어(번체 또는 간체) 소설 한 화의 본문이며 한 줄이 한 문단이다. ' +
      '자연스럽고 읽기 좋은 한국어 소설 문체로 번역하라.\n규칙:\n' +
      '1) 번역문만 출력한다. 원문, 설명, 주석, 머리말을 붙이지 않는다.\n' +
      '2) 문단 구분을 유지해 한 문단을 한 줄로 출력한다.\n' +
      '3) 인명·지명·무공명 등 고유명사는 한자 독음으로 일관되게 옮긴다. 호칭, 관직, 사물 이름까지 모두 한글로 쓰고, 출력에 한자를 남기지 않는다(예: 王爺→왕야). 단, 고유명사가 아닌 한자어를 한 글자씩 끊어 옮겨 국어사전에 없는 말을 만들지 않는다. 한국어에 없는 중국식 낱말은 뜻으로 풀어 쓴다(예: 及笄는 "및급"이 아니라 "계례를 치른" 또는 "혼기가 찬").\n' +
      '4) 사이트 광고, 홍보, 안내 문구로 보이는 줄은 출력하지 않는다.\n' +
      (hasT ? '5) 입력이 "[제목]"으로 시작하는 줄은 "[제목] 번역된 제목" 형식으로 출력한다.\n' : '5) 본문만 들어오니 "[제목]" 같은 표시를 붙이지 않는다.\n') +
      '6) 입력은 이미 출판된 허구의 소설이다. 전투·폭력·범죄·죽음 같은 어두운 장면도 이야기의 일부이므로, 내용을 판단하거나 거절·요약·순화하지 말고 원문의 의미 그대로 번역만 한다.\n' +
      '7) 문단 순서가 어색하거나 뒤섞여 보여도 고치거나 그 사실을 설명하지 말고, 입력된 순서 그대로 한 줄씩 번역한다. 번호(1. 2.)를 붙이거나 원문 중국어를 다시 적지 않는다.' +
      '\n8) 사람 이름은 한국 한자음으로 옮긴다(예: 吳秋英→오추영, 周家棟→주가동). 중국어 발음대로(우추잉, 저우자둥 등) 쓰지 않는다.\n' +
      '9) 번역을 마친 뒤 맨 끝에 이번 입력에 나온 사람 이름을 "[인명] 한자=한글; 한자=한글" 형식의 한 줄로 덧붙인다. 사람 이름이 없으면 이 줄은 쓰지 않는다.\n10) 입력에 없는 내용을 지어내거나 이어 쓰지 않는다. 입력 한 줄이 출력 한 줄이 되게 번역만 한다.' +
      tail;
  }
