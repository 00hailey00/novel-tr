  // ===================== OpenRouter 연결 =====================
  // 설정(cfg): url 주소, key API 키, m 모델, models 저장해 둔 모델 목록, alt 막혔을 때 쓸 모델
  // 키는 Violentmonkey 저장소에만 있고, 요청 머리글 말고는 어디에도(화면, 오류 메시지, 콘솔) 쓰지 않음
  var OR_URL = 'https://openrouter.ai/api/v1/chat/completions';
  // 데이터를 남기지 않는 업체만: 맞는 업체가 없으면 이 조건을 풀지 않고 멈춤
  var OR_PROVIDER = { zdr: true, data_collection: 'deny' };
  var REASON = ['none', 'minimal', 'low']; // 추론은 끄고, 끌 수 없는 모델이면 가장 낮게
  function orReady(C) { return !!(C && C.key && String(C.m || '').trim()); }
  function sleep(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  function whyShort(e) {
    var m = (e && e.message) || '';
    if (/시간 초과/.test(m)) return '응답이 너무 늦음';
    if (/네트워크/.test(m)) return '인터넷 연결 끊김';
    if (/API 429/.test(m)) return '요청이 너무 많음';
    if (/API 5\d\d/.test(m)) return '서버 오류 ' + (m.match(/API (5\d\d)/) || [])[1];
    if (/API \d+/.test(m)) return m.slice(0, 40);
    return m.slice(0, 30) || '알 수 없음';
  }
  // 오류 사유는 짧게만: 응답 본문에는 원문이나 번역문이 섞일 수 있어서 통째로 남기지 않음.
  // 업체가 돌려준 문구도 한글이나 한자가 많으면(본문 조각일 수 있음) 버림
  function safeReason(j) {
    var e = j && j.error; if (!e) return '';
    var m = String(e.message || e.code || '').split(/\n/)[0].slice(0, 120);
    if (((m.match(/[가-힣\u3400-\u9fff]/g) || []).length) > 8) m = '';
    return m;
  }
  function apiError(status, j) { var e = new Error('API ' + status + (safeReason(j) ? ': ' + safeReason(j) : '')); e.status = status; return e; }
  // 데이터 정책(zdr, data_collection)에 맞는 업체가 없다는 응답
  function noPolicyEndpoint(status, j) {
    var m = safeReason(j);
    return (status === 404 || status === 400) && /data policy|zero data retention|\bzdr\b|data.?collection|no endpoints found matching your/i.test(m);
  }
  // 조금씩 받은 응답(SSE: "data: {...}" 줄들)에서 번역 글자만 모음 (추론 글자는 버림)
  function sseParse(t) {
    var out = '', fin = null, err = null, any = false;
    String(t).split(/\r?\n/).forEach(function (l) {
      var m = l.match(/^data:\s*(.*)$/); if (!m || m[1] === '[DONE]') return;
      var j; try { j = JSON.parse(m[1]); } catch (e) { return; } any = true;
      if (j.error) err = j;
      var c = j.choices && j.choices[0]; if (!c) return;
      var d = c.delta || c.message; if (d && typeof d.content === 'string') out += d.content;
      if (c.finish_reason) fin = c.finish_reason;
    });
    return { any: any, text: dropThink(out), finishReason: fin, err: err };
  }
  // 일부 업체는 모델이 생각한 과정을 <think>…</think>로 본문에 섞어 보냄: 그 부분은 번역이 아니니 버림 (아직 안 닫혔으면 다 버림)
  function dropThink(t) {
    t = String(t || '');
    var c = t.lastIndexOf('</think>'); if (c >= 0) return t.slice(c + 8).replace(/^\s+/, '');
    if (/^\s*<think>/.test(t)) return '';
    return t;
  }
  // bud: 이번 일(한 화 번역 등)에 남은 요청 횟수 { n }. 다 쓰면 더 보내지 않고 멈춤 (끝없이 다시 보내지 않게)
  async function callApi(text, temp, sys, onStatus, model, onDelta, bud) {
    var say = onStatus || function () { };
    var C = cfg();
    if (!orReady(C)) throw new Error('번역 설정이 필요해요. 아래 "번역 설정 열기"를 눌러 OpenRouter 키와 모델을 넣어 주세요.');
    var mm = String(model || C.m).trim();
    var rl = (C.rlv || {})[mm] || 0; // 이 모델에서 받아 준 가장 낮은 추론 단계
    function body() {
      return JSON.stringify({
        model: mm,
        messages: [{ role: 'system', content: sys || sysPrompt(C) }, { role: 'user', content: text }],
        temperature: typeof temp === 'number' ? temp : 0.3,
        max_tokens: 12000,
        stream: true,
        reasoning: { effort: REASON[rl], exclude: true },
        provider: OR_PROVIDER
      });
    }
    var last = null;
    for (var t = 0; t < 3; t++) {
      if (bud) { if (bud.n <= 0) throw new Error('LIMIT: 요청 횟수 한도에 닿아 멈췄어요'); bud.n--; }
      try {
        say(t ? '다시 요청하는 중 (' + whyShort(last) + ')' : '응답 기다리는 중');
        var r = await gxhr({ method: 'POST', url: String(C.url || OR_URL).trim(), anonymous: true, timeout: 300000, first: t === 0 ? 90000 : 120000, idle: 40000,
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + C.key, 'X-Title': 'novel-tr' }, data: body(),
          onbytes: function (txt) { var pz = sseParse(txt); if (pz.text) { say('번역 받는 중'); if (onDelta) onDelta(pz.text); } } });
        var sp = sseParse(r.responseText || ''), j = null;
        if (!sp.any) { try { j = JSON.parse(r.responseText); } catch (e) { j = {}; } }
        var ej = sp.err || j;
        if (r.status < 200 || r.status >= 300 || (ej && ej.error)) {
          var st = r.status >= 200 && r.status < 300 ? ((ej.error && ej.error.code) | 0) || 500 : r.status;
          if (noPolicyEndpoint(st, ej)) throw new Error('POLICY: 데이터를 남기지 않는 업체(ZDR) 중에 이 모델(' + mm + ')을 서비스하는 곳이 없어요. 설정에서 다른 모델을 골라 주세요.');
          if ((st === 400 || st === 404) && /reason|effort|think/i.test(safeReason(ej)) && rl < REASON.length - 1) { // 추론을 끌 수 없는 모델: 한 단계씩 올림
            rl++; var lv = (cfg() || C).rlv || {}; lv[mm] = rl; cfgPatch({ rlv: lv }); t--; if (bud) bud.n++; continue;
          }
          if (st === 401) throw new Error('API 401: OpenRouter 키가 맞지 않아요. 설정에서 키를 확인해 주세요.');
          if (st === 402) throw new Error('API 402: OpenRouter 크레딧이 부족해요.');
          if (st === 404 && /model/i.test(safeReason(ej))) throw new Error('API 404: 모델 이름(' + mm + ')을 찾지 못했어요.');
          throw apiError(st, ej);
        }
        var out, why;
        if (sp.any) { out = sp.text; why = sp.finishReason; }
        else { var c = j.choices && j.choices[0]; out = c && c.message && c.message.content || ''; why = c && c.finish_reason; }
        if (why === 'length') throw new Error('MAX_TOKENS: 출력이 잘림');
        if (why === 'content_filter') throw new Error('번역 결과 없음 (SAFETY)');
        if (!out) throw new Error('번역 결과 없음 (' + (why || '알 수 없음') + ')');
        if (!((C.okm || {})[mm + '|' + rl])) { var ok0 = (cfg() || C).okm || {}; ok0[mm + '|' + rl] = 1; cfgPatch({ okm: ok0 }); } // 이 모델은 이 설정으로 된다는 표시
        return out;
      } catch (e) {
        last = e;
        if (/^(LIMIT|POLICY|MAX_TOKENS)|번역 결과 없음|설정이 필요|API (400|401|402|403|404)/.test(e.message)) throw e;
        if (/API 429/.test(e.message) && bud) bud.n++; // 몰려서 거절된 요청은 요금이 없어서 상한에서 빼지 않음
        if (/API (408|429|500|502|503|504)/.test(e.message) && t < 2) { say(/429/.test(e.message) ? '요청이 몰려 잠시 기다리는 중' : whyShort(e) + ', 잠시 뒤 다시'); await sleep(4000 * (t + 1) + (/429/.test(e.message) ? Math.random() * 3000 : 0)); continue; } // 429는 동시에 거절된 요청끼리 또 몰리지 않게 조금씩 다르게 기다림
        if (/시간 초과|네트워크/.test(e.message) && t < 1) { say('응답이 늦어 다시 요청'); await sleep(1500); continue; }
        throw e;
      }
    }
    throw last;
  }
