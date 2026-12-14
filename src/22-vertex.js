  function urlFor(C, loc) {
    var host = loc === 'global' ? 'aiplatform.googleapis.com'
      : /^(us|eu)$/.test(loc) ? 'aiplatform.' + loc + '.rep.googleapis.com'
      : loc + '-aiplatform.googleapis.com';
    return 'https://' + host + '/v1/projects/' + encodeURIComponent(C.sa.project_id) + '/locations/' + encodeURIComponent(loc) +
      '/publishers/google/models/' + encodeURIComponent(C.m) + (C.stream ? ':streamGenerateContent?alt=sse' : ':generateContent');
  }
  function sleep(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  function whyShort(e) {
    var m = (e && e.message) || '';
    if (/시간 초과/.test(m)) return '응답이 너무 늦음';
    if (/네트워크/.test(m)) return '인터넷 연결 끊김';
    if (/API 429/.test(m)) return '요청이 너무 많음';
    if (/API 5\d\d/.test(m)) return '구글 서버 오류 ' + (m.match(/API (5\d\d)/) || [])[1];
    if (/API 401/.test(m)) return '로그인 만료, 다시 인증';
    if (/API \d+/.test(m)) return m.slice(0, 40);
    return m.slice(0, 30) || '알 수 없음';
  }
  // 구글이 가끔 한 요청만 유난히 오래 붙잡고 있음: 일정 시간 답이 없으면 다른 지역 서버에도 같은 요청을 보내 먼저 온 답을 씀
  var HEDGE_MS = 25000;
  // 아주 느릴 때만: 25초 동안 글자가 하나도 안 오면 다른 지역 서버 2곳에도 같은 요청. 먼저 글자를 보내기 시작한 쪽만 남기고 나머지는 취소
  function hedgedSend(mk, alts, onHedge, onBad, onText) {
    return new Promise(function (res, rej) {
      var boxes = [], pend = 0, done = false, hedged = false, out0 = null, ht = null, win = -1;
      function finish(f, v) { done = true; clearTimeout(ht); boxes.forEach(function (b) { if (b.abort) b.abort(); }); f(v); }
      function got(i, r, e) {
        pend--; if (done) return;
        if (r && r.status >= 200 && r.status < 300 && (win < 0 || win === i)) { boxes[i] = {}; return finish(res, r); }
        if (i > 0 && r && onBad) onBad(alts[i - 1], r);
        if (i === 0) out0 = { r: r, e: e }; // 결과를 정할 때는 원래 서버 쪽을 우선 (다른 지역의 '모델 없음' 404가 최종 오류가 되지 않게)
        if (i === win) win = -1;
        if (i === 0 && !hedged) { boxes[0] = {}; return r ? finish(res, r) : finish(rej, e); } // 다른 서버에 보내기 전 오류는 평소대로 처리
        if (!pend) out0 && out0.r ? finish(res, out0.r) : finish(rej, (out0 && out0.e) || new Error('응답이 너무 오래 걸려요 (시간 초과)'));
      }
      function start(i) {
        var o = mk(i); o._box = boxes[i] = {}; pend++;
        o.onbytes = function (t) {
          if (done || !/^\s*data:/m.test(t)) return; // 오류 응답(404 등)이 아니라 진짜 번역 글자가 올 때만
          if (win < 0) { win = i; clearTimeout(ht); if (hedged) boxes.forEach(function (b, k) { if (k !== i && b.abort) { b.abort(); boxes[k] = {}; } }); }
          if (win === i && onText) onText(t);
        };
        gxhr(o).then(function (r) { got(i, r); }, function (e) { got(i, null, e); });
      }
      if (alts.length) ht = setTimeout(function () { if (done || win >= 0) return; hedged = true; if (onHedge) onHedge(); alts.forEach(function (a, k) { start(k + 1); }); }, HEDGE_MS);
      start(0);
    });
  }
  // 조금씩 받은 응답(SSE: "data: {...}" 줄들)에서 번역 글자만 모음
  function sseParse(t) {
    var out = '', fin = null, block = null, any = false;
    String(t).split(/\r?\n/).forEach(function (l) {
      var m = l.match(/^data:\s*(.*)$/); if (!m) return;
      var j; try { j = JSON.parse(m[1]); } catch (e) { return; } any = true;
      var c = j.candidates && j.candidates[0];
      if (c && c.content && c.content.parts) c.content.parts.forEach(function (p) { if (!p.thought && p.text) out += p.text; });
      if (c && c.finishReason) fin = c.finishReason;
      if (j.promptFeedback && j.promptFeedback.blockReason) block = j.promptFeedback.blockReason;
    });
    return { any: any, text: out, finishReason: fin, block: block };
  }
  async function callApi(text, temp, sys, onStatus, model, onDelta) {
    var SAFE = ['OFF', 'BLOCK_NONE', 'BLOCK_ONLY_HIGH'];
    var say = onStatus || function () { };
    var C = cfg();
    if (!C || !C.sa || !C.sa.private_key) throw new Error('번역 설정이 필요해요. 아래 "번역 설정 열기"를 눌러 처음 한 번만 설정해 주세요.');
    var req = {
      systemInstruction: { parts: [{ text: sys || sysPrompt(C) }] },
      contents: [{ role: 'user', parts: [{ text: text }] }],
      generationConfig: { temperature: typeof temp === 'number' ? temp : 0.3, maxOutputTokens: 30000 },
      safetySettings: ['HARM_CATEGORY_HARASSMENT', 'HARM_CATEGORY_HATE_SPEECH',
        'HARM_CATEGORY_SEXUALLY_EXPLICIT', 'HARM_CATEGORY_DANGEROUS_CONTENT']
        .map(function (c) { return { category: c, threshold: SAFE[C.safe || 0] }; })
    };
    var THINK = ['minimal', 'low'];
    if (!C.noThink) req.generationConfig.thinkingConfig = { thinkingLevel: THINK[C.thinkIdx || 0] || 'low' };
    var locs = [C.loc || 'global', 'global', 'us', 'us-central1'].filter(function (v, i, a) { return a.indexOf(v) === i; }), li = 0;
    var last;
    for (var t = 0; t < 4; t++) {
      try {
        var tk = await token(t > 0 && last && /API 401/.test(last.message));
        say(t ? '다시 요청하는 중 (' + whyShort(last) + ')' : '응답 기다리는 중');
        var body = JSON.stringify(req), mm = model || C.m, badL = (C.badLoc || {})[mm] || {};
        var alts = C.noHedge ? [] : ['global', 'us', 'us-central1', 'us-east5', 'europe-west4', 'asia-northeast1']
          .filter(function (l) { return l !== locs[li] && !badL[l]; }).slice(0, 2);
        var C3 = Object.assign({}, C, { stream: 1 }); if (model) C3.m = model;
        var r = await hedgedSend(function (i) {
          return { method: 'POST', url: urlFor(C3, i ? alts[i - 1] : locs[li]), anonymous: true, timeout: 300000, first: t === 0 ? 90000 : 120000, idle: 40000,
            headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tk }, data: body };
        }, alts, function () { say('응답이 너무 늦어 다른 구글 서버 ' + alts.length + '곳에도 같이 요청하는 중'); },
        function (loc, rr) { // 이 모델이 없는 지역은 다음부터 빼기
          if (rr.status === 404) { var bl = (cfg() || C).badLoc || {}; (bl[mm] = bl[mm] || {})[loc] = 1; cfgPatch({ badLoc: bl }); C.badLoc = bl; }
        }, function (txt) { // 글자가 오는 대로 화면에
          var pz = sseParse(txt); if (pz.text) { say('번역 받는 중'); if (onDelta) onDelta(pz.text); }
        });
        var j; try { j = JSON.parse(r.responseText); if (Array.isArray(j)) j = j[0] || {}; } catch (e) { j = {}; }
        if (r.status === 404 && li < locs.length - 1) { li++; t--; continue; }
        if (r.status === 400 && req.generationConfig.thinkingConfig && /think/i.test(r.responseText || '')) {
          if ((C.thinkIdx || 0) < THINK.length - 1) { C.thinkIdx = (C.thinkIdx || 0) + 1; req.generationConfig.thinkingConfig = { thinkingLevel: THINK[C.thinkIdx] }; }
          else { delete req.generationConfig.thinkingConfig; C.noThink = 1; }
          cfgPatch({ thinkIdx: C.thinkIdx, noThink: C.noThink }); t--; continue;
        }
        if (r.status === 400 && (C.safe || 0) < SAFE.length - 1 && /threshold|safety|harm/i.test(r.responseText || '')) {
          C.safe = (C.safe || 0) + 1; cfgPatch({ safe: C.safe });
          req.safetySettings.forEach(function (x) { x.threshold = SAFE[C.safe]; }); t--; continue;
        }
        if (r.status >= 200 && r.status < 300 && locs[li] !== C.loc) { C.loc = locs[li]; cfgPatch({ loc: C.loc }); }
        if (r.status < 200 || r.status >= 300) throw new Error('API ' + r.status + ': ' + ((j.error && j.error.message) || r.responseText || '').slice(0, 300));
        var sp = sseParse(r.responseText || ''), cand, out, why;
        if (sp.any) { out = sp.text; why = sp.finishReason; if (!out) why = sp.block || why; }
        else { // 한 번에 받은 응답(예전 방식)
          cand = j.candidates && j.candidates[0]; why = cand && cand.finishReason;
          out = cand && cand.content && cand.content.parts ? cand.content.parts.filter(function (p) { return !p.thought; }).map(function (p) { return p.text || ''; }).join('') : '';
          if (!out) why = (j.promptFeedback && j.promptFeedback.blockReason) || why;
        }
        if (why === 'MAX_TOKENS') throw new Error('MAX_TOKENS: 출력이 잘림');
        if (out && why && why !== 'STOP' && BLOCKED.test(why)) throw new Error('번역 결과 없음 (' + why + ')'); // 쓰다가 중간에 막힘
        if (!out) throw new Error('번역 결과 없음 (' + (why || '알 수 없음') + ')');
        return out;
      } catch (e) {
        last = e;
        if (/MAX_TOKENS|번역 결과 없음|토큰 발급|설정이 필요/.test(e.message)) break;
        if (/API (429|500|502|503|504)/.test(e.message) && t < 3) { say(/429/.test(e.message) ? '구글에 요청이 몰려 잠시 기다리는 중' : whyShort(e) + ', 잠시 뒤 다시'); await sleep(5000 * (t + 1)); continue; }
        if (/시간 초과/.test(e.message)) say('응답이 늦어 다시 요청');
        if (/API 4(00|03|04)/.test(e.message) || (/시간 초과/.test(e.message) && t > 0) || (/API 401/.test(e.message) && t > 0)) break;
        await sleep(1500 * (t + 1));
      }
    }
    throw last;
  }

