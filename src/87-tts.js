
  // ===================== 듣기 (TTS) =====================
  // 브라우저 내장 speechSynthesis만 씀 (휴대폰의 삼성/구글 TTS 음성). 키나 유료 서비스 없음.
  // 재생을 누르면 그 자리에서 문단들을 한꺼번에 대기열에 넣음 (onend로 하나씩 잇지 않음: 화면이 꺼지면 끊길 수 있어서).
  // 번역이 더 나오거나 다음 화가 붙으면 뒤에 더 넣음(tts.fill). 일시정지는 '멈추고 그 문단 기억', 다시 재생은 '그 문단 처음부터'
  // (안드로이드 TTS는 pause()/resume()이 안 먹는 경우가 많아서).
  var SS = window.speechSynthesis || null;
  var tts = { on: false, playing: false, gen: 0, queued: [], cur: null, wake: null, voices: [], more: false, timer: 0 };
  function ttsLog(msg, e) { console.error('[novel-tr] 듣기: ' + msg, e ? (e.error || e.name || e.message || '') : ''); } // 읽던 문장(번역문)이 같이 찍히지 않게 오류 이름만
  function ttsVoices() {
    if (!SS) return [];
    try { tts.voices = SS.getVoices() || []; } catch (e) { tts.voices = []; }
    return tts.voices;
  }
  function ttsVoice() { // 고른 음성, 없으면 한국어 음성 (ko-KR 먼저)
    var vs = ttsVoices(), v = null;
    if (prefs.ttsVoice) v = vs.filter(function (x) { return x.voiceURI === prefs.ttsVoice; })[0];
    if (!v) v = vs.filter(function (x) { return /^ko[-_]KR/i.test(x.lang); })[0] || vs.filter(function (x) { return /^ko/i.test(x.lang); })[0];
    return v || null;
  }
  if (SS) {
    ttsVoices();
    try { SS.addEventListener('voiceschanged', function () { ttsVoices(); if (tts.on) ttsBarSync(); }); } catch (e) { SS.onvoiceschanged = function () { ttsVoices(); if (tts.on) ttsBarSync(); }; }
  }
  // 읽을 글: 번역된 문단과 각 화의 제목만 (버튼, 원문 대기 문단, 메뉴는 빼고), 화면 순서대로
  function ttsNodes() {
    return [].filter.call(wrap.querySelectorAll('h2.cht, p.tr'), function (n) {
      if (n.tagName === 'H2') return n.style.display !== 'none' && (n.textContent || '').trim();
      return (n.textContent || '').trim() && !n.classList.contains('live');
    });
  }
  function ttsTextOf(n) {
    if (n.tagName === 'H2') { var s = n.closest('section'), l = s && s.querySelector('.chl'); return ((l && l.style.display !== 'none' ? l.textContent + '. ' : '') + n.textContent).trim(); }
    return n.textContent.replace(/\s+/g, ' ').trim();
  }
  function ttsFirstVisible() { // 지금 화면 맨 위쯤의 문단
    var ns = ttsNodes(), top = sc.getBoundingClientRect().top + 60;
    for (var i = 0; i < ns.length; i++) if (ns[i].getBoundingClientRect().bottom > top) return ns[i];
    return ns[0] || null;
  }
  function ttsMark(n) {
    [].forEach.call(wrap.querySelectorAll('.ttsnow'), function (x) { if (x !== n) x.classList.remove('ttsnow'); });
    if (!n) return;
    n.classList.add('ttsnow');
    var r = n.getBoundingClientRect(), vh = sc.clientHeight;
    if (Date.now() - (tts.userScroll || 0) > 4000 && (r.top < 70 || r.bottom > vh - 160)) { progScroll = Date.now(); n.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  }
  function ttsUtter(n, gen) {
    var u = new SpeechSynthesisUtterance(ttsTextOf(n)), v = ttsVoice();
    if (v && !tts.noVoice) { u.voice = v; u.lang = v.lang; } else u.lang = 'ko-KR';
    u.rate = prefs.ttsRate || 1;
    u.onstart = function () {
      if (gen !== tts.gen) return;
      if (ttsSleepDue(n)) { tts.cur = n; ttsMark(n); ttsSleepFire(); return; } // 예약 꺼짐: 이 문단은 읽지 않고 멈춤 (다시 재생하면 여기부터)
      if (!tts.started) { tts.started = true; clearTimeout(tts.startT); if (tts.fixNote) { toast(tts.fixNote); tts.fixNote = ''; } }
      tts.cur = n; ttsMark(n);
      var k = tts.queued.indexOf(n);
      if (k >= 0 && tts.queued.length - k <= 3) ttsFill(); // 끝이 가까우면 뒤에 더 넣기 (번역이 더 나왔거나 다음 화)
      ttsAhead(n);
    };
    u.onend = function () {
      if (gen !== tts.gen) return;
      if (tts.sleep && tts.sleep.sec && tts.sleep.sec.contains(n)) { // '이 화 끝까지': 이 화의 마지막 문단이면 다음 화 첫 문단이 시작되기 전에 멈춤
        var ns = ttsNodes(), nx = ns[ns.indexOf(n) + 1];
        if (!nx || !tts.sleep.sec.contains(nx)) { if (nx) { tts.cur = nx; ttsMark(nx); } ttsSleepFire(); return; }
      }
      if (tts.queued[tts.queued.length - 1] === n) { // 대기열 끝까지 읽음: 더 넣을 게 없으면 멈춤 (자동 넘김이면 다음 화를 기다림)
        if (!ttsFill()) { if (!(prefs.ttsAuto && ttsWaitNext())) ttsStop(true); }
      }
    };
    u.onerror = function (e) {
      if (gen !== tts.gen || /interrupted|canceled/i.test(e && e.error || '')) return;
      ttsLog('읽기 오류 ' + (e && e.error), e);
      if (/not-allowed/i.test(e && e.error || '')) { ttsStop(true); toast('재생 버튼을 한 번 눌러 주세요'); }
    };
    return u;
  }
  // 대기열 뒤에 새로 생긴 문단을 넣음. 넣은 게 있으면 true
  function ttsFill() {
    if (!tts.playing) return false;
    var ns = ttsNodes(), last = tts.queued[tts.queued.length - 1], i = last ? ns.indexOf(last) : -1, add = ns.slice(i + 1);
    if (!add.length) {
      if (prefs.ttsAuto) ttsWaitNext();
      return false;
    }
    add.forEach(function (n) { tts.queued.push(n); SS.speak(ttsUtter(n, tts.gen)); });
    return true;
  }
  // 자동 넘김을 미리: 마지막으로 불러온 화를 읽기 시작하면 바로 다음 화를 불러와 번역해 둠.
  // 번역이 끝나면(show의 완료) 대기열 뒤에 들어가서, 화면이 꺼진 동안에도 다음 화까지 이어 읽음
  function ttsAhead(n) {
    if (!prefs.ttsAuto || (tts.sleep && tts.sleep.sec)) return;
    var L = lastItem(); if (!L || L.isLast || !L.done || appending || !L.sec.contains(n)) return;
    appendNext();
  }
  // 자동 넘김: 마지막 화를 거의 다 읽었으면 다음 화를 불러오고, 번역이 나오는 대로 넣음
  function ttsWaitNext() {
    if (tts.sleep && tts.sleep.sec) return true; // '이 화 끝까지'면 다음 화를 불러오지 않음
    var L = lastItem(); if (!L || L.isLast) return false;
    if (tts.queued.length && L.sec.contains(tts.queued[tts.queued.length - 1]) && L.done) appendNext();
    clearInterval(tts.timer);
    tts.timer = setInterval(function () { // 번역이 다 나오기를 기다렸다가 이어 넣음
      if (!tts.playing) return clearInterval(tts.timer);
      if (SS.speaking && SS.pending) return; // 아직 읽을 게 남음
      if (ttsFill()) clearInterval(tts.timer);
      else { var L2 = lastItem(); if (L2 && L2.isLast) { clearInterval(tts.timer); if (!SS.speaking) ttsStop(true); } }
    }, 1500);
    return true;
  }
  // n부터 읽기 (반드시 탭한 핸들러 안에서 바로 불림)
  function ttsFrom(n) {
    if (!SS || !window.SpeechSynthesisUtterance) { ttsLog('이 브라우저는 speechSynthesis를 지원하지 않아요'); toast('이 브라우저는 소리 내어 읽기를 지원하지 않아요'); return; }
    if (!ttsVoice()) { // 한국어 음성이 없거나 목록이 아직 비어 있음: 알리고, 기본 음성(ko-KR 요청)으로 일단 읽어 봄
      ttsLog('한국어 음성을 찾지 못했어요. 음성 목록: ' + (ttsVoices().map(function (v) { return v.lang + ' ' + v.name; }).join(', ') || '(비어 있음)'));
      if (ttsVoices().length) toast('한국어 음성이 없어요. 휴대폰 설정에서 한국어 TTS 음성을 설치해 주세요');
    }
    var ns = ttsNodes(); if (!n) n = ttsFirstVisible(); var i = ns.indexOf(n);
    if (i < 0) { toast('읽을 문단이 없어요'); return; }
    tts.gen++; SS.cancel();
    tts.playing = true; tts.queued = ns.slice(i);
    tts.queued.forEach(function (x) { SS.speak(ttsUtter(x, tts.gen)); });
    try { SS.resume(); } catch (e) { } // 예전에 pause()가 걸려 있던 엔진 깨우기
    tts.cur = n; ttsMark(n); ttsWake(true); ttsBarSync();
    ttsAhead(n);
    tts.started = false; clearTimeout(tts.startT);
    var g0 = tts.gen; tts.startT = setTimeout(function () { ttsUnstick(n, g0, 1); }, 2500);
  }
  // 재생을 눌렀는데 첫 문단이 시작되지 않고 멈춰 있을 때 (재생 버튼만 바뀌고 소리가 안 남):
  // 1) 대기열을 비우고 다시, 2) 고른 음성이 실제로는 소리를 못 내는 것일 수 있어서 기본 한국어 음성으로 다시, 3) 그래도 안 되면 멈추고 알림
  // (예전 2.4.1~2.4.15의 '백그라운드 유지용 작은 소리'는 TTS 엔진의 소리 차례를 뺏어 엔진을 멈추게 해서 뺐음)
  function ttsUnstick(n, g, step) {
    if (g !== tts.gen || !tts.playing || tts.started) return;
    if (SS.speaking) { ttsLog('시작 알림 없이 읽고 있음'); tts.started = true; return; } // 시작 알림(onstart)을 안 주는 엔진: 실제로 읽고 있으면 건드리지 않음
    if (step >= 3) { ttsLog('재생을 눌렀는데 읽기가 시작되지 않아요 (음성 엔진 응답 없음)'); ttsStop(true); toast('음성이 나오지 않아요. 파이어폭스를 완전히 껐다가 다시 열어 보세요'); return; }
    if (step === 1) ttsLog('읽기가 시작되지 않아서 대기열을 비우고 다시 시작');
    else { ttsLog('읽기가 시작되지 않아서 기본 한국어 음성으로 다시 시작'); tts.noVoice = true; tts.fixNote = '고른 음성이 소리를 내지 않아서 기본 음성으로 읽어요'; }
    var ns = ttsNodes(), i = ns.indexOf(n); if (i < 0) i = 0;
    tts.gen++; try { SS.cancel(); } catch (e) { }
    tts.queued = ns.slice(i);
    tts.queued.forEach(function (x) { SS.speak(ttsUtter(x, tts.gen)); });
    try { SS.resume(); } catch (e) { }
    var g1 = tts.gen; tts.startT = setTimeout(function () { ttsUnstick(n, g1, step + 1); }, 3000);
  }
  function ttsPause() { // 멈추고 지금 문단을 기억 (다시 재생하면 그 문단 처음부터)
    tts.gen++; tts.playing = false; clearInterval(tts.timer);
    try { SS.cancel(); } catch (e) { }
    ttsWake(false); ttsBarSync();
  }
  function ttsStop(keepBar) {
    tts.gen++; tts.playing = false; clearInterval(tts.timer);
    try { SS && SS.cancel(); } catch (e) { }
    tts.cur = null; tts.queued = []; ttsMark(null); ttsWake(false);
    if (!keepBar) { tts.on = false; app.classList.remove('tts'); ttsSleepSet(null); }
    ttsBarSync();
  }

  // 예약 꺼짐: 몇 분 뒤 또는 지금 화가 끝나면 멈춤 (듣다가 잠들어도 계속 읽지 않게).
  // 화면이 꺼지면 타이머가 늦게 돌 수 있어서, 문단을 새로 읽기 시작할 때마다 시간을 다시 봄
  function ttsSleepDue(n) {
    var s = tts.sleep; if (!s) return false;
    if (s.at) return Date.now() >= s.at;
    return !!(s.sec && n && !s.sec.contains(n));
  }
  function ttsSleepFire() {
    var was = tts.sleep; ttsSleepSet(null);
    if (tts.playing) ttsPause();
    toast(was && was.sec ? '이 화를 다 읽어서 멈췄어요' : '예약 꺼짐 시간이 되어 멈췄어요');
  }
  function fmtMin(m) { return m >= 60 ? Math.floor(m / 60) + '시간' + (m % 60 ? ' ' + m % 60 + '분' : '') : m + '분'; }
  function ttsSleepLeft() {
    var s = tts.sleep; if (!s) return '';
    if (s.sec) return '이 화 끝';
    return fmtMin(Math.max(0, Math.ceil((s.at - Date.now()) / 60000)));
  }
  function ttsSleepSet(v, tag) { // v: null(끔), 분(숫자), 'end'(이 화 끝까지). tag: 어느 버튼이 켜졌는지 ('c' = 직접 정함)
    clearInterval(tts.sleepT); tts.sleep = null;
    if (v === 'end') {
      var n = tts.cur || ttsFirstVisible(), it = n && chapters.filter(function (c) { return c.sec.contains(n); })[0];
      if (it) tts.sleep = { sec: it.sec, v: 'end' };
    } else if (v) tts.sleep = { at: Date.now() + v * 60000, v: tag || v };
    if (tts.sleep && tts.sleep.at) tts.sleepT = setInterval(function () {
      if (!tts.sleep) return clearInterval(tts.sleepT);
      if (Date.now() >= tts.sleep.at) { if (tts.playing) ttsSleepFire(); else ttsSleepSet(null); ttsBarSync(); return; }
      var c = ttsBar.querySelector('.tsl'); if (c) c.textContent = ttsSleepLeft(); // 막대 전체를 다시 그리지 않음 (음성 목록을 열어 둔 채일 수 있음)
    }, 15000);
  }

  // 읽는 동안 화면 켜 두기 (Screen Wake Lock)
  function ttsWake(on) {
    if (on && prefs.ttsWake && tts.playing && navigator.wakeLock && !tts.wake) {
      navigator.wakeLock.request('screen').then(function (w) { tts.wake = w; w.addEventListener('release', function () { if (tts.wake === w) tts.wake = null; }); })
        .catch(function (e) { ttsLog('화면 켜 두기 실패', e); });
    } else if (!on && tts.wake) { try { tts.wake.release(); } catch (e) { } tts.wake = null; }
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && tts.playing) ttsWake(true); });
  // 재생 막대
  var ttsBar = el('div', 'ttsbar');
  root.querySelector('.app').appendChild(ttsBar);
  function ttsBarSync() {
    var rate = (prefs.ttsRate || 1).toFixed(1), vs = ttsVoices(), cv = ttsVoice();
    var ko = vs.filter(function (v) { return /^ko/i.test(v.lang); }), other = vs.filter(function (v) { return !/^ko/i.test(v.lang); });
    var opt = function (v) { return '<option value="' + esc(v.voiceURI) + '"' + (cv && cv.voiceURI === v.voiceURI ? ' selected' : '') + '>' + esc(v.name + ' (' + v.lang + ')') + '</option>'; };
    ttsBar.innerHTML = '<div class="tr1">' +
      '<button class="tb pri" data-act="ttsPlay" aria-label="' + (tts.playing ? '일시정지' : '재생') + '">' + (tts.playing ? I.pause : I.play) + '</button>' +
      '<button class="tb" data-act="ttsStop" aria-label="정지">' + I.stop + '</button>' +
      '<span class="tsp"><button class="tb" data-act="ttsRate" data-v="-1" aria-label="느리게">−</button><b>' + rate + '×</b><button class="tb" data-act="ttsRate" data-v="1" aria-label="빠르게">+</button></span>' +
      (tts.sleep ? '<b class="tsl" aria-label="예약 꺼짐까지">' + ttsSleepLeft() + '</b>' : '') +
      '<button class="tb' + (tts.more ? ' on' : '') + '" data-act="ttsMore" aria-label="듣기 설정">' + I.gear + '</button>' +
      '<button class="tb" data-act="ttsClose" aria-label="닫기">' + I.x + '</button></div>' +
      (tts.more ? '<div class="tr2"><label>음성<select class="ttsv">' + (vs.length ? '' : '<option>음성 목록을 기다리는 중…</option>') +
        (ko.length ? '<optgroup label="한국어">' + ko.map(opt).join('') + '</optgroup>' : '') + (other.length ? '<optgroup label="다른 언어">' + other.map(opt).join('') + '</optgroup>' : '') + '</select></label>' +
        '<div class="tsr"><span>예약 꺼짐</span><span class="seg">' + [['', '끔'], [60, '1시간'], [120, '2시간'], [180, '3시간'], ['end', '이 화 끝'], ['c', '직접']].map(function (o) {
          var on = o[0] === 'c' ? !!(tts.sleepEdit || (tts.sleep && tts.sleep.v === 'c')) : o[0] === '' ? !tts.sleep && !tts.sleepEdit : !!(tts.sleep && tts.sleep.v === o[0]);
          return '<button data-act="ttsSleep" data-v="' + o[0] + '"' + (on ? ' class="on"' : '') + '>' + o[1] + '</button>';
        }).join('') + '</span>' +
        (tts.sleepEdit ? (function () { var cm = prefs.ttsSleepC || 240; // 직접 정하기: 시간과 분
          return '<span class="tsc"><input class="tsh" type="number" inputmode="numeric" min="0" max="23" value="' + Math.floor(cm / 60) + '" aria-label="시간"><i>시간</i>' +
            '<input class="tsm" type="number" inputmode="numeric" min="0" max="59" value="' + cm % 60 + '" aria-label="분"><i>분 뒤</i><button data-act="ttsSleepGo">켜기</button></span>'; })() : '') +
        '</div>' +
        '<button class="tt" data-act="ttsOpt" data-k="ttsAuto"><span>다 읽으면 다음 화로</span><i class="gtg' + (prefs.ttsAuto ? ' on' : '') + '"></i></button>' +
        '<button class="tt" data-act="ttsOpt" data-k="ttsWake"><span>읽는 동안 화면 켜 두기</span><i class="gtg' + (prefs.ttsWake ? ' on' : '') + '"></i></button></div>' : '');
    [].forEach.call(ttsBar.querySelectorAll('.tsc input'), function (x) { x.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); var g = ttsBar.querySelector('[data-act=ttsSleepGo]'); if (g) g.click(); } }; });
    var sel = ttsBar.querySelector('.ttsv');
    if (sel) sel.onchange = function () { prefs.ttsVoice = sel.value; tts.noVoice = false; savePrefs(); if (tts.playing) ttsFrom(tts.cur); };
    var tb = root.querySelector('.ttsb'); if (tb) tb.classList.toggle('on', tts.on);
  }
  function ttsRate(d) { // 0.5~2배, 0.1씩. 읽는 중이면 잠깐 뒤 지금 문단부터 새 속도로
    prefs.ttsRate = Math.max(0.5, Math.min(2, Math.round(((prefs.ttsRate || 1) + d * 0.1) * 10) / 10)); savePrefs(); ttsBarSync();
    if (tts.playing && tts.cur) ttsFrom(tts.cur); // 탭 안에서 바로 (자동 재생 막힘 방지)
  }
  sc.addEventListener('touchmove', function () { tts.userScroll = Date.now(); }, { passive: true });
  sc.addEventListener('wheel', function () { tts.userScroll = Date.now(); }, { passive: true });
